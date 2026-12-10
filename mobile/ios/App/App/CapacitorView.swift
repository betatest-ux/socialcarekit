import SwiftUI
import UIKit
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        AppViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// Registers the app's own native plugins with the Capacitor bridge.
class AppViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(SCKPrintPlugin())
    }
}

/// window.print() for the web view (used by the Body Map tool). Called from
/// public/assets/js/app-bridge.js; the page's @media print styles apply.
@objc(SCKPrintPlugin)
public class SCKPrintPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SCKPrintPlugin"
    public let jsName = "SCKPrint"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "print", returnType: CAPPluginReturnPromise)
    ]

    @objc func print(_ call: CAPPluginCall) {
        let name = call.getString("name") ?? "SocialCareKit"
        DispatchQueue.main.async {
            guard let webView = self.bridge?.webView else {
                call.reject("Printing is not available")
                return
            }
            let info = UIPrintInfo(dictionary: nil)
            info.outputType = .general
            info.jobName = name
            let controller = UIPrintInteractionController.shared
            controller.printInfo = info
            controller.printFormatter = webView.viewPrintFormatter()
            controller.present(animated: true) { _, completed, error in
                if let error = error {
                    call.reject(error.localizedDescription)
                } else {
                    call.resolve(["completed": completed])
                }
            }
        }
    }
}
