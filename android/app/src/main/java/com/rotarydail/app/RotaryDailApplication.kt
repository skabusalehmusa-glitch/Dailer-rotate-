package com.rotarydail.app

import android.app.Application

class RotaryDailApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        // Shared repositories and low-latency SoundPool can be warmed here.
    }
}
