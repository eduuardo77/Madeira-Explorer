package expo.modules.videoexport

import android.app.Activity
import android.content.ClipData
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import androidx.core.content.FileProvider
import java.io.File

/**
 * The gallery side of the video you keep (T-329, D-112).
 *
 * One video per trip: saving the same trip again writes over the file the app
 * made before (`replace`), so trying the choices never fills the gallery. An
 * app may write to the MediaStore files it created without asking, on Android
 * 10 and later. If that file is gone (deleted, moved), a new one is made.
 *
 * Android 9 and earlier would need the storage permission to reach the
 * gallery, which the app does not hold: there the video is shared, not saved
 * (`save` returns null).
 */
object Gallery {
  /** The saved video's address, and whether it replaced the one before; null when this Android cannot save. */
  fun save(context: Context, file: File, displayName: String, folder: String, replace: Uri?): Pair<Uri, Boolean>? {
    if (Build.VERSION.SDK_INT < 29) return null
    val resolver = context.contentResolver
    if (replace != null) {
      val written = try {
        resolver.openOutputStream(replace, "wt")?.use { out -> file.inputStream().use { it.copyTo(out) } }
          ?: throw IllegalStateException("no stream")
        true
      } catch (e: Exception) {
        false // Gone, or no longer ours: make a new one.
      }
      if (written) {
        // The trip may have grown since, and the name carries its dates (T-333,
        // found 4 Dec: a replaced video kept its old end date). The video is
        // already saved, so a refused rename only leaves the old name; it must
        // not fall through and make a second copy.
        try {
          resolver.update(replace, ContentValues().apply { put(MediaStore.Video.Media.DISPLAY_NAME, displayName) }, null, null)
        } catch (e: Exception) {
        }
        return Pair(replace, true)
      }
    }
    val values = ContentValues().apply {
      put(MediaStore.Video.Media.DISPLAY_NAME, displayName)
      put(MediaStore.Video.Media.MIME_TYPE, "video/mp4")
      put(MediaStore.Video.Media.RELATIVE_PATH, "Movies/$folder")
      put(MediaStore.Video.Media.IS_PENDING, 1)
    }
    val uri = resolver.insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, values) ?: throw IllegalStateException("gallery refused the video")
    resolver.openOutputStream(uri)!!.use { out -> file.inputStream().use { it.copyTo(out) } }
    values.clear()
    values.put(MediaStore.Video.Media.IS_PENDING, 0)
    resolver.update(uri, values, null, null)
    return Pair(uri, false)
  }

  /**
   * Android's share sheet with a file and a caption (T-359): the video from the
   * gallery, or the trip picture from the app's cache. `text` rides as
   * EXTRA_TEXT, which WhatsApp and most messengers show beside the file.
   *
   * A `file://` address is handed out through expo-sharing's FileProvider
   * (`<package>.SharingFileProvider`, which already serves the cache): another
   * app cannot read a raw file path. ClipData carries the read grant through
   * the chooser to whichever app is picked.
   */
  fun share(activity: Activity, address: Uri, mimeType: String, title: String, text: String?) {
    val uri = if (address.scheme == "file") {
      FileProvider.getUriForFile(activity, activity.packageName + ".SharingFileProvider", File(address.path!!))
    } else address
    val send = Intent(Intent.ACTION_SEND).apply {
      type = mimeType
      putExtra(Intent.EXTRA_STREAM, uri)
      if (!text.isNullOrEmpty()) putExtra(Intent.EXTRA_TEXT, text)
      clipData = ClipData.newRawUri(null, uri)
      addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    }
    activity.startActivity(Intent.createChooser(send, title))
  }

  /** The phone's own player, from the gallery. */
  fun open(activity: Activity, uri: Uri) {
    activity.startActivity(Intent(Intent.ACTION_VIEW).apply {
      setDataAndType(uri, "video/mp4")
      addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    })
  }
}
