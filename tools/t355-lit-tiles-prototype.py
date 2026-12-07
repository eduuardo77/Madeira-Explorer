# T-355 prototype (7 Dec 2026): applies the lit-roads tile overlay to node_modules/expo-maps GoogleMapsView.kt.
# Usage: python tools/t355-lit-tiles-prototype.py app/node_modules/expo-maps/android/src/main/java/expo/modules/maps/GoogleMapsView.kt
# Then give the lit-roads polyline in NativeMapScreen.tsx an id starting 'tiles-'. Not shipped; see TASKS T-355.
import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
s=s.replace("import com.google.maps.android.compose.Polyline\n","import com.google.maps.android.compose.Polyline\nimport com.google.maps.android.compose.TileOverlay\nimport com.google.android.gms.maps.model.Tile\nimport com.google.android.gms.maps.model.TileProvider\n",1)
old="""      polylineState.forEachIndexed { index, (polyline, coordinates, spans) ->
        BrumaPolyline("""
new="""      polylineState.forEachIndexed { index, (polyline, coordinates, spans) ->
        if (polyline.id.startsWith("tiles-")) {
          val provider = remember(polyline, coordinates) {
            LitTiles(splitAtGaps(coordinates, polyline.gaps), polyline.color, polyline.widthSteps, context.resources.displayMetrics.density)
          }
          TileOverlay(tileProvider = provider, fadeIn = false, zIndex = 1f)
        } else
        BrumaPolyline("""
assert old in s; s=s.replace(old,new,1)
s=s.rstrip()+"""

// Bruma (T-355 prototype): the lit roads painted into map tiles on the phone.
// Google scales a tile while the camera moves, so a pinch costs no line work.
private class LitTiles(
  runs: List<List<LatLng>>,
  private val color: Int,
  private val steps: List<WidthStep>,
  density: Float
) : TileProvider {
  private val tilePx = (256 * density).toInt()
  private val chunks = ArrayList<DoubleArray>()
  private val boxes = ArrayList<DoubleArray>()

  init {
    for (run in runs) {
      var i = 0
      while (i < run.size - 1) {
        val end = minOf(run.size, i + 64)
        val xy = DoubleArray((end - i) * 2)
        var minX = 1.0; var minY = 1.0; var maxX = 0.0; var maxY = 0.0
        for (k in i until end) {
          val p = run[k]
          val x = (p.longitude + 180.0) / 360.0
          val s = Math.sin(Math.toRadians(p.latitude))
          val y = 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)
          xy[(k - i) * 2] = x; xy[(k - i) * 2 + 1] = y
          minX = minOf(minX, x); maxX = maxOf(maxX, x); minY = minOf(minY, y); maxY = maxOf(maxY, y)
        }
        chunks.add(xy); boxes.add(doubleArrayOf(minX, minY, maxX, maxY))
        i = end - 1
      }
    }
  }

  override fun getTile(x: Int, y: Int, zoom: Int): Tile {
    val n = (1 shl zoom).toDouble()
    val width = ((steps.firstOrNull { zoom >= it.fromZoom } ?: steps.lastOrNull())?.width ?: 8f)
    val margin = width / tilePx / n
    val x0 = x / n; val y0 = y / n; val x1 = (x + 1) / n; val y1 = (y + 1) / n
    val scale = n * tilePx
    val path = android.graphics.Path()
    var any = false
    for (c in chunks.indices) {
      val b = boxes[c]
      if (b[2] < x0 - margin || b[0] > x1 + margin || b[3] < y0 - margin || b[1] > y1 + margin) continue
      val xy = chunks[c]
      path.moveTo(((xy[0] - x0) * scale).toFloat(), ((xy[1] - y0) * scale).toFloat())
      var k = 2
      while (k < xy.size) {
        path.lineTo(((xy[k] - x0) * scale).toFloat(), ((xy[k + 1] - y0) * scale).toFloat())
        k += 2
      }
      any = true
    }
    if (!any) return TileProvider.NO_TILE
    val bitmap = Bitmap.createBitmap(tilePx, tilePx, Bitmap.Config.ARGB_8888)
    val paint = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply {
      style = android.graphics.Paint.Style.STROKE
      strokeCap = android.graphics.Paint.Cap.ROUND
      strokeJoin = android.graphics.Paint.Join.ROUND
      strokeWidth = width
      this.color = this@LitTiles.color
    }
    android.graphics.Canvas(bitmap).drawPath(path, paint)
    val out = java.io.ByteArrayOutputStream()
    bitmap.compress(Bitmap.CompressFormat.PNG, 100, out)
    bitmap.recycle()
    return Tile(tilePx, tilePx, out.toByteArray())
  }
}
"""
open(p,'w',encoding='utf-8',newline='\n').write(s)
