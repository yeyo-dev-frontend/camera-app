package expo.modules.horrorshare

import android.content.ClipData
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import androidx.core.content.FileProvider
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

class HorrorShareModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()
  private var pendingPromise: Promise? = null

  override fun definition() = ModuleDefinition {
    Name("HorrorShare")

    AsyncFunction("shareImageWithTextAsync") { imageUri: String, text: String, dialogTitle: String, promise: Promise ->
      if (pendingPromise != null) {
        promise.reject("E_BUSY", "Ya hay una acción de compartir en curso.", null)
        return@AsyncFunction
      }
      val parsed = Uri.parse(imageUri)
      val filePath = parsed.path
      if (parsed.scheme != "file" || filePath.isNullOrBlank()) {
        promise.reject("E_INPUT", "Se requiere una imagen local válida.", null)
        return@AsyncFunction
      }
      val file = File(filePath)
      if (!file.exists()) {
        promise.reject("E_NOT_FOUND", "No se encontró la tarjeta de evidencia.", null)
        return@AsyncFunction
      }
      try {
        val contentUri = FileProvider.getUriForFile(
          context,
          "${context.packageName}.HorrorShareFileProvider",
          file
        )
        val sendIntent = Intent(Intent.ACTION_SEND).apply {
          type = "image/jpeg"
          putExtra(Intent.EXTRA_STREAM, contentUri)
          if (text.isNotBlank()) {
            putExtra(Intent.EXTRA_TEXT, text)
          }
          if (dialogTitle.isNotBlank()) {
            putExtra(Intent.EXTRA_SUBJECT, dialogTitle)
          }
          clipData = ClipData.newRawUri(dialogTitle.ifBlank { "Tarjeta de evidencia" }, contentUri)
          addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        val chooser = Intent.createChooser(sendIntent, dialogTitle.ifBlank { null }).apply {
          addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        val sendMatches = context.packageManager.queryIntentActivities(
          sendIntent,
          PackageManager.MATCH_DEFAULT_ONLY
        )
        val chooserMatches = context.packageManager.queryIntentActivities(
          chooser,
          PackageManager.MATCH_DEFAULT_ONLY
        )
        for (info in sendMatches + chooserMatches) {
          context.grantUriPermission(
            info.activityInfo.packageName,
            contentUri,
            Intent.FLAG_GRANT_READ_URI_PERMISSION
          )
        }
        pendingPromise = promise
        appContext.throwingActivity.startActivityForResult(chooser, REQUEST_CODE)
      } catch (error: Exception) {
        pendingPromise = null
        promise.reject("E_SHARE", error.message ?: "No se pudo compartir la tarjeta.", error)
      }
    }.runOnQueue(Queues.MAIN)

    OnActivityResult { _, (requestCode) ->
      if (requestCode == REQUEST_CODE && pendingPromise != null) {
        pendingPromise?.resolve(null)
        pendingPromise = null
      }
    }

    OnDestroy {
      val orphaned = pendingPromise
      pendingPromise = null
      orphaned?.reject("E_CANCELLED", "La acción de compartir fue interrumpida.", null)
    }
  }

  companion object {
    private const val REQUEST_CODE = 8612
  }
}
