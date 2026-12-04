package com.trainword.motorash

import android.annotation.SuppressLint
import android.content.Intent
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.webkit.WebViewAssetLoader

class MainActivity : ComponentActivity() {

    private var webView: WebView? = null

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // 上次闪退过 → 先进诊断页，避免反复闪退
        val crash = getSharedPreferences("crash", MODE_PRIVATE).getString("last", null)
        if (crash != null) {
            startActivity(Intent(this, CrashActivity::class.java))
            finish()
            return
        }

        try {
            buildWebView()
        } catch (t: Throwable) {
            showError(t)
        }
    }

    private fun buildWebView() {
        val wv = WebView(this).apply {
            setBackgroundColor(Color.rgb(17, 22, 27))
            layoutParams = android.view.ViewGroup.LayoutParams(
                android.view.ViewGroup.LayoutParams.MATCH_PARENT,
                android.view.ViewGroup.LayoutParams.MATCH_PARENT
            )
        }
        webView = wv
        setContentView(wv)
        // 必须在 setContentView 之后：此时 DecorView 才创建，insetsController 才不为 null
        immersiveFullscreen()

        // https://appassets.androidplatform.net/ → APK 内 assets/，游戏用绝对路径引用资源
        val assetLoader = WebViewAssetLoader.Builder()
            .setDomain("appassets.androidplatform.net")
            .addPathHandler("/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        wv.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            mediaPlaybackRequiresUserGesture = false
            cacheMode = WebSettings.LOAD_NO_CACHE
            loadWithOverviewMode = true
            useWideViewPort = true
            setNeedInitialFocus(false)
        }

        // 原生震动桥接：WebView 的 navigator.vibrate 在很多机型上被禁用，这里用系统 Vibrator
        wv.addJavascriptInterface(object {
            @JavascriptInterface
            fun vibrate(ms: Long) {
                try {
                    val vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                        val vm = getSystemService(android.os.VibratorManager::class.java)
                        vm?.defaultVibrator
                    } else {
                        @Suppress("DEPRECATION")
                        getSystemService(android.content.Context.VIBRATOR_SERVICE) as? android.os.Vibrator
                    }
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        vibrator?.vibrate(
                            android.os.VibrationEffect.createOneShot(ms, android.os.VibrationEffect.DEFAULT_AMPLITUDE)
                        )
                    } else {
                        @Suppress("DEPRECATION")
                        vibrator?.vibrate(ms)
                    }
                } catch (_: Throwable) {}
            }
        }, "MotoVibrator")

        wv.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? = assetLoader.shouldInterceptRequest(request.url)

            // 渲染进程被系统杀掉（大游戏常见）→ 显示诊断而不是白屏/闪退
            override fun onRenderProcessGone(
                view: WebView,
                detail: RenderProcessGoneDetail
            ): Boolean {
                showError(RuntimeException("WebView 渲染进程被终止 (didCrash=${detail.didCrash()})"))
                return true
            }
        }

        wv.loadUrl("https://appassets.androidplatform.net/index.html")
    }

    private fun immersiveFullscreen() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            // API 37 上 DecorView 未就绪时 getter 自身会抛 NPE，用 try 兜底
            try {
                window.insetsController?.let { c ->
                    c.hide(WindowInsets.Type.statusBars() or WindowInsets.Type.navigationBars())
                    c.systemBarsBehavior =
                        WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                }
            } catch (_: Throwable) {
                // 全屏失败不影响游戏，忽略
            }
        } else {
            @Suppress("DEPRECATION")
            window.decorView.systemUiVisibility = (
                View.SYSTEM_UI_FLAG_FULLSCREEN
                    or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    or View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    or View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                )
        }
    }

    private fun showError(t: Throwable) {
        val sw = java.io.StringWriter()
        t.printStackTrace(java.io.PrintWriter(sw))
        val info = buildString {
            append("系统: Android ").append(Build.VERSION.RELEASE)
                .append(" (API ").append(Build.VERSION.SDK_INT).append(")\n")
            append(sw)
        }
        getSharedPreferences("crash", MODE_PRIVATE)
            .edit().putString("last", info).apply()
        val saved = CrashLogger.save(this, info)
        getSharedPreferences("crash", MODE_PRIVATE)
            .edit().putString("download", saved ?: "导出失败").apply()
        startActivity(Intent(this, CrashActivity::class.java))
        finish()
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (webView?.canGoBack() == true) webView?.goBack() else super.onBackPressed()
    }

    override fun onDestroy() {
        webView?.destroy()
        super.onDestroy()
    }
}
