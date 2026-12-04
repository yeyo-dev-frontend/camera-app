import ExpoModulesCore
import UIKit

public class HorrorShareModule: Module {
  public func definition() -> ModuleDefinition {
    Name("HorrorShare")

    AsyncFunction("shareImageWithTextAsync") { (imageUri: String, text: String, dialogTitle: String, promise: Promise) in
      guard let url = URL(string: imageUri), url.isFileURL else {
        promise.reject("E_INPUT", "Se requiere una imagen local válida.")
        return
      }
      guard FileManager.default.fileExists(atPath: url.path) else {
        promise.reject("E_NOT_FOUND", "No se encontró la tarjeta de evidencia.")
        return
      }
      guard let presenter = Self.topViewController() else {
        promise.reject("E_NO_VIEW", "No se pudo abrir la hoja de compartir.")
        return
      }

      var items: [Any] = [url]
      if !text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
        items.append(text)
      }

      let controller = UIActivityViewController(activityItems: items, applicationActivities: nil)
      if !dialogTitle.isEmpty {
        controller.setValue(dialogTitle, forKey: "subject")
      }
      if let popover = controller.popoverPresentationController {
        popover.sourceView = presenter.view
        popover.sourceRect = CGRect(
          x: presenter.view.bounds.midX,
          y: presenter.view.bounds.midY,
          width: 1,
          height: 1
        )
        popover.permittedArrowDirections = []
      }
      controller.completionWithItemsHandler = { _, _, _, error in
        if let error = error {
          promise.reject("E_SHARE", error.localizedDescription)
        } else {
          promise.resolve(nil)
        }
      }
      presenter.present(controller, animated: true)
    }.runOnQueue(.main)
  }

  private static func topViewController() -> UIViewController? {
    let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
    let root = scenes.flatMap { $0.windows }.first(where: { $0.isKeyWindow })?.rootViewController
    var current = root
    while let presented = current?.presentedViewController {
      current = presented
    }
    return current
  }
}
