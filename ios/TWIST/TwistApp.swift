import SwiftUI
import WebKit

private let paper = UIColor(red: 250 / 255, green: 250 / 255, blue: 248 / 255, alpha: 1)

@main
struct TwistApp: App {
    var body: some Scene {
        WindowGroup {
            ZStack {
                Color(uiColor: paper).ignoresSafeArea() // the strip behind the clock and the home bar
                Site()
            }
            .preferredColorScheme(.light)
        }
    }
}

/// Shows the TWIST site that is packed inside the app.
struct Site: UIViewRepresentable {
    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let web = WKWebView()
        web.navigationDelegate = context.coordinator
        web.allowsBackForwardNavigationGestures = true
        web.isOpaque = false
        web.backgroundColor = paper
        web.scrollView.backgroundColor = paper
        web.scrollView.contentInsetAdjustmentBehavior = .never

        let folder = Bundle.main.bundleURL.appendingPathComponent("twist-site", isDirectory: true)
        var page = "index.html"
        #if DEBUG
        page = ProcessInfo.processInfo.environment["TWIST_PAGE"] ?? page // lets the automatic check open any page
        #endif
        web.loadFileURL(folder.appendingPathComponent(page), allowingReadAccessTo: folder)
        return web
    }

    func updateUIView(_ web: WKWebView, context: Context) {}

    final class Coordinator: NSObject, WKNavigationDelegate {
        func webView(_ web: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            decisionHandler(action.request.url?.isFileURL == true ? .allow : .cancel)
        }

        // iOS may stop the page to free memory while the app is in the background
        func webViewWebContentProcessDidTerminate(_ web: WKWebView) { web.reload() }
    }
}
