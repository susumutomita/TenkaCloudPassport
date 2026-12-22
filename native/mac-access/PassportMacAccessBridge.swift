import React
import SwiftUI
import UIKit

/// The React Native side opens a modal, but cannot supply a host or credentials.
@objc(PassportMacAccess)
final class PassportMacAccessBridge: NSObject {
    @objc static func requiresMainQueueSetup() -> Bool { false }

    @objc(present:resolver:rejecter:)
    func present(_ locale: String, resolver resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        DispatchQueue.main.async {
            guard let root = RCTPresentedViewController(),
                  root.viewIfLoaded?.window != nil,
                  root.presentedViewController == nil,
                  !(root is UIHostingController<PassportMacAccessView>) else {
                reject("UNAVAILABLE", "Cannot open Mac Screen Sharing.", nil)
                return
            }
            let modal = UIHostingController(rootView: PassportMacAccessView(isJapanese: locale == "ja"))
            modal.modalPresentationStyle = .fullScreen
            root.present(modal, animated: true) { resolve(nil) }
        }
    }
}
