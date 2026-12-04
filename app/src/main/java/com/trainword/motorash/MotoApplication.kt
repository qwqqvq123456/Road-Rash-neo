package com.trainword.motorash

import android.app.Application
import android.os.Build
import android.os.Process
import java.io.PrintWriter
import java.io.StringWriter

class MotoApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        val previous = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { thread, throwable ->
            try {
                val sw = StringWriter()
                throwable.printStackTrace(PrintWriter(sw))
                val info = buildString {
                    append("设备: ").append(Build.MANUFACTURER).append(' ').append(Build.MODEL).append('\n')
                    append("系统: Android ").append(Build.VERSION.RELEASE)
                        .append(" (API ").append(Build.VERSION.SDK_INT).append(")\n")
                    append("进程/线程: ").append(thread.name).append("\n\n")
                    append(sw.toString())
                }
                getSharedPreferences("crash", MODE_PRIVATE)
                    .edit().putString("last", info).apply()
                // 同时导出到公共 Download 目录
                val saved = CrashLogger.save(this, info)
                getSharedPreferences("crash", MODE_PRIVATE)
                    .edit().putString("download", saved ?: "导出失败").apply()
            } catch (_: Throwable) {
            }
            Process.killProcess(Process.myPid())
            kotlin.system.exitProcess(1)
        }
    }
}
