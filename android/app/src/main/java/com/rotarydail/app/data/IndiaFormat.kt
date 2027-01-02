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

    private val dateLikeRegex = Regex("^\\d{4}[-/.]\\d{1,2}[-/.]\\d{1,2}$")
    private val phoneCandidateRegex = Regex("(?:\\+?\\d[\\d\\s\\-().,;]{5,24}\\d|\\*[\\d*#]{1,18}#)")

    fun sanitizeDialInput(raw: String): String {
        val decoded = try {
            android.net.Uri.decode(raw) ?: raw
        } catch (_: Throwable) {
            raw
        }
        val stripped = decoded.trim()
            .removePrefix("tel:")
            .removePrefix("TEL:")
            .trim()
        val sb = StringBuilder()
        for (ch in stripped) {
            when {
                ch.isDigit() || ch == '*' || ch == '#' || ch == ',' || ch == ';' -> sb.append(ch)
                ch == '+' && sb.isEmpty() -> sb.append(ch)
            }
        }
        return sb.toString()
    }

    /**
     * Detects a valid dialable phone number inside copied clipboard text.
     * Rejects URLs, plain sentences without a phone pattern, ISO dates, and tiny codes.
     */
    fun extractDialableNumber(raw: String?): String? {
        if (raw.isNullOrBlank()) return null
        val trimmed = raw.trim()
        if (trimmed.length > 240) return null
        val lower = trimmed.lowercase()
        if (lower.startsWith("http://") || lower.startsWith("https://") || lower.startsWith("www.")) {
            return null
        }

        val cleanedDirect = sanitizeDialInput(trimmed)
        if (isEmergency(cleanedDirect)) return cleanedDirect
        if (cleanedDirect.startsWith("*") && cleanedDirect.endsWith("#") && cleanedDirect.length >= 3) {
            return cleanedDirect
        }

        // First check if the entire trimmed text is essentially just a phone number
        val onlyPhoneChars = trimmed.removePrefix("tel:").removePrefix("TEL:").all {
            it.isDigit() || it in " +-().,;*" || it == '#'
        }
        if (onlyPhoneChars && !dateLikeRegex.matches(trimmed)) {
            val digitCount = cleanedDirect.count { it.isDigit() }
            if (digitCount in 7..15) return cleanedDirect
        }

        // Otherwise extract the best phone-like token from short copied text (e.g. "Call +91 98201 44120")
        val match = phoneCandidateRegex.findAll(trimmed).firstOrNull { m ->
            val candidate = m.value.trim()
            if (dateLikeRegex.matches(candidate)) return@firstOrNull false
            val sanitized = sanitizeDialInput(candidate)
            val dCount = sanitized.count { it.isDigit() }
            dCount in 8..15 || (sanitized.startsWith("*") && sanitized.endsWith("#"))
        } ?: return null

        val result = sanitizeDialInput(match.value)
        return result.ifEmpty { null }
    }

    fun normalize10(raw: String): String {
        val base = raw.substringBefore(',').substringBefore(';')
        val d = base.filter { it.isDigit() }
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
        val trimmed = raw.trim()
        if (trimmed.isEmpty()) return "+91"

        // Preserve USSD codes verbatim (e.g. *#06#)
        if (trimmed.contains('*') || trimmed.contains('#')) {
            return sanitizeDialInput(trimmed).ifEmpty { trimmed }
        }

        // Preserve DTMF pause/wait extensions (common for Swiggy / IVR masked numbers)
        val sepIdx = trimmed.indexOfFirst { it == ',' || it == ';' }
        val mainPart = if (sepIdx >= 0) trimmed.substring(0, sepIdx) else trimmed
        val extPart = if (sepIdx >= 0) trimmed.substring(sepIdx) else ""

        val d = mainPart.filter { it.isDigit() }
        if (d.isEmpty()) return trimmed
        if (isEmergency(d) && extPart.isEmpty()) return d

        // Toll-free 1800 / 1860 numbers
        if ((d.startsWith("1800") || d.startsWith("1860")) && d.length >= 8) {
            val formatted = when {
                d.length == 11 -> "${d.substring(0, 4)} ${d.substring(4, 7)} ${d.substring(7)}"
                d.length == 10 -> "${d.substring(0, 4)} ${d.substring(4, 7)} ${d.substring(7)}"
                else -> d
            }
            return formatted + extPart
        }

        // Explicit non-Indian international number (+1..., +44..., etc.)
        if (mainPart.trimStart().startsWith("+") && !d.startsWith("91") && d.length >= 7) {
            return "+$d$extPart"
        }

        val formattedMain = when {
            d.startsWith("91") && d.length > 10 && d.length <= 12 -> {
                val local = d.substring(2)
                if (local.length <= 5) "+91 $local" else "+91 ${local.substring(0, 5)} ${local.substring(5)}"
            }
            d.startsWith("0") && d.length == 11 -> {
                val local = d.substring(1)
                "+91 ${local.substring(0, 5)} ${local.substring(5)}"
            }
            d.length > 12 -> "+$d"
            d.length <= 5 -> "+91 $d"
            d.length <= 10 -> "+91 ${d.substring(0, 5)} ${d.substring(5)}"
            else -> "+$d"
        }
        return formattedMain + extPart
    }

    fun formatDuration(seconds: Long): String {
        if (seconds <= 0L) return "0:00"
        val h = seconds / 3600
        val m = (seconds % 3600) / 60
        val s = seconds % 60
        return if (h > 0) "%d:%02d:%02d".format(h, m, s) else "%d:%02d".format(m, s)
    }
}
