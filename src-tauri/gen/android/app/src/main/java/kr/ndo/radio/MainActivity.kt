package kr.ndo.radio

import android.os.Bundle
import android.view.WindowManager
import android.webkit.WebView
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat

// 태블릿용 NDO Radio
// - 화면을 꺼지지 않게 둔다: 정해진 시간에 라디오를 틀어야 하므로, 앱이 앞에 떠 있는 동안 잠들면 안 된다.
// - 위 상태 표시줄 · 아래 내비게이션 막대를 숨기고 라디오가 화면을 다 쓴다(가장자리에서 밀면 잠깐 나타남).
// - 웹뷰가 페이지의 viewport 폭(main.jsx의 TABLET_W)을 따르게 해, 화면 크기에 맞춰 통째로 확대 · 축소되게 한다.
//   (자동 재생 허용 mediaPlaybackRequiresUserGesture = false 는 Wry가 이미 켜 둔다)
class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    WindowCompat.setDecorFitsSystemWindows(window, false)
    hideSystemBars()
  }

  override fun onWindowFocusChanged(hasFocus: Boolean) {
    super.onWindowFocusChanged(hasFocus)
    if (hasFocus) hideSystemBars()
  }

  override fun onWebViewCreate(webView: WebView) {
    webView.settings.useWideViewPort = true
    webView.settings.loadWithOverviewMode = true
    webView.overScrollMode = WebView.OVER_SCROLL_NEVER
  }

  private fun hideSystemBars() {
    WindowInsetsControllerCompat(window, window.decorView).apply {
      hide(WindowInsetsCompat.Type.systemBars())
      systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
    }
  }
}
