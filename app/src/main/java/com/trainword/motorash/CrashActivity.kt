package com.trainword.motorash

import android.app.Activity
import android.graphics.Color
import android.graphics.Typeface
import android.os.Bundle
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

/** 闪退诊断页：显示堆栈 + 日志导出位置，便于反馈。 */
class CrashActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val prefs = getSharedPreferences("crash", MODE_PRIVATE)
        val crashText = prefs.getString("last", "未知错误") ?: "未知错误"
        val savedAt = prefs.getString("download", "未知") ?: "未知"

        val header = TextView(this).apply {
            text = "游戏上次闪退。日志已导出到：\nDownload 目录（moto-crash-*.txt）\n导出状态：$savedAt\n\n下面是诊断信息：\n\n"
            textSize = 13f
            setTextColor(Color.rgb(255, 200, 120))
        }
        val textView = TextView(this).apply {
            this.text = crashText
            textSize = 13f
            setTextColor(Color.rgb(230, 230, 230))
            typeface = Typeface.MONOSPACE
        }
        val retryButton = Button(this).apply {
            text = "清空诊断并重新启动"
            setOnClickListener {
                getSharedPreferences("crash", MODE_PRIVATE).edit().clear().apply()
                startActivity(android.content.Intent(this@CrashActivity, MainActivity::class.java))
                finish()
            }
        }
        val box = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.rgb(17, 22, 27))
            val pad = 24
            setPadding(pad, pad, pad, pad)
            addView(header)
            addView(textView)
            addView(retryButton)
        }
        setContentView(ScrollView(this).apply { addView(box) })
    }
}
