package com.rotarydail.app.data

data class SmsTemplateItem(val lang: String, val text: String)

object IndiaFormat {
    val emergencyNumbers = listOf(
        "112" to "Emergency",
        "100" to "Police",
        "108" to "Ambulance",
        "101" to "Fire"
    )

    val indianCarriers = listOf("Jio", "Airtel", "Vi", "BSNL")

    val smsTemplates = listOf(
        SmsTemplateItem("EN", "Can't talk right now. I'll call you back shortly."),
        SmsTemplateItem("EN", "In a meeting. Please send a message."),
        SmsTemplateItem("EN", "Driving right now. Will call once I stop."),
        SmsTemplateItem("HI", "अभी बात नहीं कर सकता। थोड़ी देर में कॉल करता हूँ।"),
        SmsTemplateItem("HI", "मीटिंग में हूँ। कृपया मैसेज भेज दें।"),
        SmsTemplateItem("HI", "अभी ड्राइव कर रहा हूँ। पहुँचकर कॉल करूँगा।")
    )

    fun normalize10(raw: String): String {
        val d = raw.filter { it.isDigit() }
        return when {
            d.length == 12 && d.startsWith("91") -> d.substring(2)
            d.length == 11 && d.startsWith("0") -> d.substring(1)
            else -> d
        }
    }

    fun isEmergency(raw: String): Boolean {
        val d = raw.filter { it.isDigit() }
        return emergencyNumbers.any { it.first == d }
    }

    fun isTraiSpam(raw: String): Boolean {
        val k = normalize10(raw)
        return k.startsWith("140") || k.startsWith("160")
    }

    fun formatIndianPhone(raw: String): String {
        val d = raw.filter { it.isDigit() }
        if (d.isEmpty()) return "+91"
        if (isEmergency(d)) return d
        val local = when {
            d.startsWith("91") && d.length > 10 && d.length <= 12 -> d.substring(2)
            d.startsWith("0") && d.length == 11 -> d.substring(1)
            else -> d
        }
        return when {
            local.length <= 5 -> "+91 $local"
            local.length <= 10 -> "+91 ${local.substring(0, 5)} ${local.substring(5)}"
            else -> "+91 $local"
        }
    }

    fun formatDuration(seconds: Long): String {
        if (seconds <= 0L) return "0:00"
        val h = seconds / 3600
        val m = (seconds % 3600) / 60
        val s = seconds % 60
        return if (h > 0) "%d:%02d:%02d".format(h, m, s) else "%d:%02d".format(m, s)
    }
}
