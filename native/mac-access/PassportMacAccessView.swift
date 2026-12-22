import SwiftUI
import RFBProtocol
import RFBTransport
import rootshellVNC

@MainActor
struct PassportMacAccessView: View {
    let isJapanese: Bool

    private func copy(_ english: String, _ japanese: String) -> String {
        isJapanese ? japanese : english
    }
    @Environment(\.scenePhase) private var scenePhase
    @Environment(\.dismiss) private var dismiss
    @State private var host = ""
    @State private var account = ""
    @State private var password = ""
    @State private var confirmed = false
    @State private var session: VNCSession?
    @State private var connection: Task<Void, Never>?
    @State private var deadline: Task<Void, Never>?
    @State private var status = ""
    @State private var keyboard = VNCKeyboardCapture()

    private var encryptedSession: VNCSession? {
        guard let session, session.connectionState.isConnected,
              case .appleComCryption(_, _, _)? = session.negotiatedContentEncryption
        else { return nil }
        return session
    }

    var body: some View {
        NavigationStack {
            Group {
                if let encryptedSession {
                    RemoteDesktopView(session: encryptedSession, keyboardCapture: keyboard)
                        .hidesHUD(true)
                        .privacySensitive()
                } else {
                    Form {
                        Text(copy("Connect only to your own Mac on trusted Wi-Fi. The Mac must allow your account in Screen Sharing.", "信頼できるWi-Fiで、自分のMacだけに接続してください。Macの画面共有で自分のアカウントを許可しておく必要があります。"))
                        TextField(copy("Private IPv4 address", "プライベートIPv4アドレス"), text: $host)
                            .keyboardType(.numbersAndPunctuation)
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()
                        TextField(copy("Mac account", "Macのアカウント"), text: $account)
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()
                        SecureField(copy("Mac password", "Macのパスワード"), text: $password)
                        Toggle(copy("This is my Mac on trusted Wi-Fi", "自分のMacで、信頼できるWi-Fiに接続しています"), isOn: $confirmed)
                        Button(copy("Connect", "接続"), action: connect)
                            .disabled(!PassportMacEndpoint.isPrivateIPv4(host) || account.isEmpty ||
                                      password.isEmpty || !confirmed || session != nil)
                        if !status.isEmpty { Text(status).accessibilityAddTraits(.updatesFrequently) }
                    }
                }
            }
            .navigationTitle(copy("Mac Screen Sharing", "Macの画面共有"))
            .toolbar {
                Button(copy("Done", "閉じる")) { stop(); dismiss() }
                if encryptedSession != nil {
                    Button(copy("Keyboard", "キーボード"), systemImage: "keyboard") { keyboard.toggle() }
                }
                if session != nil {
                    Button(copy("Disconnect", "切断")) { stop() }
                }
            }
        }
        .onChange(of: scenePhase) { _, phase in
            if phase != .active { stop() }
        }
        .onChange(of: session?.connectionState) { _, state in
            guard let state else { return }
            switch state {
            case .disconnected, .failed:
                stop(message: copy("Connection closed. Check Screen Sharing access and try again.", "接続が切れました。Macの画面共有でアカウントが許可されているか確認してください。"))
            default: break
            }
        }
        .onDisappear { stop() }
    }

    private func connect() {
        guard PassportMacEndpoint.isPrivateIPv4(host), !account.isEmpty, !password.isEmpty, confirmed,
              session == nil, scenePhase == .active else { return }
        let candidate = VNCSession(configuration: VNCConfiguration(
            enableHighPerformanceMode: false, videoQualityMode: .standard,
            enableRemoteAudio: false, promptForLoginPasswordAtLoginWindow: false,
            enableProtocolTrace: false, reconnectionPolicy: .init(isEnabled: false),
            securityPolicy: .appleSRP
        ))
        let credentials = VNCCredentials(host: host, password: password, username: account)
        password = ""
        confirmed = false
        session = candidate
        status = copy("Waiting for an encrypted Mac session…", "暗号化された接続を確立しています…")
        connection = Task {
            guard !Task.isCancelled, session === candidate else { return }
            do {
                try await candidate.connect(credentials: credentials)
                if Task.isCancelled || session !== candidate { candidate.disconnect() }
            } catch {
                guard session === candidate else { return }
                stop(message: copy("Could not authenticate to Mac Screen Sharing.", "Macの画面共有に接続できませんでした。アドレスと認証情報を確認してください。"))
            }
        }
        deadline = Task {
            do { try await Task.sleep(for: .seconds(15)) } catch { return }
            guard session === candidate, encryptedSession == nil else { return }
            stop(message: copy("An encrypted Mac session could not be established.", "暗号化された接続を確立できませんでした。"))
        }
    }

    private func stop(message: String = "") {
        let previous = session
        session = nil
        connection?.cancel()
        connection = nil
        deadline?.cancel()
        deadline = nil
        keyboard.release()
        password = ""
        confirmed = false
        status = message
        previous?.disconnect()
    }
}
