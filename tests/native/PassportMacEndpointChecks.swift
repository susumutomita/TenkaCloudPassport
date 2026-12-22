@main enum PassportMacEndpointChecks {
static func main() {
for ip in ["10.0.0.1","172.16.0.1","172.31.255.254","192.168.0.1"] {
  precondition(PassportMacEndpoint.isPrivateIPv4(ip), ip)
}
for ip in ["172.15.0.1","172.32.0.1","8.8.8.8","100.64.0.1","127.0.0.1","169.254.0.1","192.168.0.0","192.168.0.255","192.168.0.256","192.168.1","192.168.0.01","192.168.0.+1","192.168.0.1:5900","https://192.168.0.1","host.local"," 192.168.0.1","192.168.0.1 ","::1","192..0.1",""] {
  precondition(!PassportMacEndpoint.isPrivateIPv4(ip), ip)
}
print("24 private endpoint cases passed")
}
}
