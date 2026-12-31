package com.rotarydail.app.data

import android.annotation.SuppressLint
import android.content.Context
import android.provider.CallLog
import android.provider.ContactsContract

data class NativeContact(
    val id: String,
    val name: String,
    val phone: String,
    val allowlisted: Boolean
)

data class NativeCallLogEntry(
    val id: String,
    val name: String?,
    val phone: String,
    val direction: String, // "incoming", "outgoing", "missed"
    val durationSec: Long,
    val timestampMs: Long,
    val isSpam: Boolean
)

data class IndiaRulesState(
    val blockUnknown: Boolean = false,
    val blockPrivate: Boolean = true,
    val blockSpamPrefixes: Boolean = true,
    val dndEnabled: Boolean = false,
    val dndStartMin: Int = 22 * 60,
    val dndEndMin: Int = 7 * 60,
    val sim1Carrier: String = "Jio",
    val sim2Carrier: String = "Airtel",
    val defaultSimSlot: Int = 0,
    val askSimEveryCall: Boolean = true,
    val muteEffects: Boolean = false,
    val rotaryVolume: Float = 0.85f,
    val receiverVolume: Float = 0.78f,
    val dialSpeed: Float = 1.0f,
    val missedSeenAtMs: Long = 0L,
    val githubOwner: String = "skabusalehmusa-glitch",
    val githubRepo: String = "Dailer-rotate-"
)

class DeviceRepositories(private val context: Context) {

    private val prefs = context.getSharedPreferences("rotary_dail_india_rules", Context.MODE_PRIVATE)

    fun loadRules(): IndiaRulesState = IndiaRulesState(
        blockUnknown = prefs.getBoolean("block_unknown", false),
        blockPrivate = prefs.getBoolean("block_private", true),
        blockSpamPrefixes = prefs.getBoolean("block_spam_prefixes", true),
        dndEnabled = prefs.getBoolean("dnd_enabled", false),
        dndStartMin = prefs.getInt("dnd_start_min", 22 * 60),
        dndEndMin = prefs.getInt("dnd_end_min", 7 * 60),
        sim1Carrier = prefs.getString("sim1_carrier", "Jio") ?: "Jio",
        sim2Carrier = prefs.getString("sim2_carrier", "Airtel") ?: "Airtel",
        defaultSimSlot = prefs.getInt("default_sim_slot", 0),
        askSimEveryCall = prefs.getBoolean("ask_sim_every_call", true),
        muteEffects = prefs.getBoolean("mute_effects", false),
        rotaryVolume = prefs.getFloat("rotary_volume", 0.85f),
        receiverVolume = prefs.getFloat("receiver_volume", 0.78f),
        dialSpeed = prefs.getFloat("dial_speed", 1.0f),
        missedSeenAtMs = prefs.getLong("missed_seen_at_ms", 0L),
        githubOwner = prefs.getString("github_owner", "skabusalehmusa-glitch") ?: "skabusalehmusa-glitch",
        githubRepo = prefs.getString("github_repo", "Dailer-rotate-") ?: "Dailer-rotate-"
    )

    fun saveRules(rules: IndiaRulesState) {
        prefs.edit()
            .putBoolean("block_unknown", rules.blockUnknown)
            .putBoolean("block_private", rules.blockPrivate)
            .putBoolean("block_spam_prefixes", rules.blockSpamPrefixes)
            .putBoolean("dnd_enabled", rules.dndEnabled)
            .putInt("dnd_start_min", rules.dndStartMin)
            .putInt("dnd_end_min", rules.dndEndMin)
            .putString("sim1_carrier", rules.sim1Carrier)
            .putString("sim2_carrier", rules.sim2Carrier)
            .putInt("default_sim_slot", rules.defaultSimSlot)
            .putBoolean("ask_sim_every_call", rules.askSimEveryCall)
            .putBoolean("mute_effects", rules.muteEffects)
            .putFloat("rotary_volume", rules.rotaryVolume)
            .putFloat("receiver_volume", rules.receiverVolume)
            .putFloat("dial_speed", rules.dialSpeed)
            .putLong("missed_seen_at_ms", rules.missedSeenAtMs)
            .putString("github_owner", rules.githubOwner)
            .putString("github_repo", rules.githubRepo)
            .apply()
    }

    fun getAllowlist(): Set<String> = prefs.getStringSet("allowlist", emptySet())?.toSet() ?: emptySet()

    fun getBlocked(): Set<String> = prefs.getStringSet("blocked", emptySet())?.toSet() ?: emptySet()

    fun toggleAllowlist(rawPhone: String) {
        val k = IndiaFormat.normalize10(rawPhone)
        if (k.isBlank()) return
        val next = getAllowlist().toMutableSet()
        if (!next.add(k)) next.remove(k)
        prefs.edit().putStringSet("allowlist", next).apply()
    }

    fun toggleBlocked(rawPhone: String) {
        val k = IndiaFormat.normalize10(rawPhone)
        if (k.isBlank()) return
        val next = getBlocked().toMutableSet()
        if (!next.add(k)) next.remove(k)
        prefs.edit().putStringSet("blocked", next).apply()
    }

    @SuppressLint("MissingPermission")
    fun loadContacts(): List<NativeContact> {
        val allowlist = getAllowlist()
        val result = mutableListOf<NativeContact>()
        return try {
            val cursor = context.contentResolver.query(
                ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                arrayOf(
                    ContactsContract.CommonDataKinds.Phone.CONTACT_ID,
                    ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
                    ContactsContract.CommonDataKinds.Phone.NUMBER
                ),
                null,
                null,
                ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME + " ASC"
            )
            cursor?.use { c ->
                val seen = mutableSetOf<String>()
                while (c.moveToNext()) {
                    val id = c.getString(0) ?: continue
                    val name = c.getString(1) ?: "Unknown"
                    val phone = c.getString(2) ?: continue
                    val key = IndiaFormat.normalize10(phone)
                    if (seen.add(key)) {
                        result += NativeContact(
                            id = id,
                            name = name,
                            phone = phone,
                            allowlisted = allowlist.contains(key)
                        )
                    }
                }
            }
            result
        } catch (_: SecurityException) {
            emptyList()
        }
    }

    @SuppressLint("MissingPermission")
    fun loadCallLog(): List<NativeCallLogEntry> {
        val result = mutableListOf<NativeCallLogEntry>()
        return try {
            val cursor = context.contentResolver.query(
                CallLog.Calls.CONTENT_URI,
                arrayOf(
                    CallLog.Calls._ID,
                    CallLog.Calls.CACHED_NAME,
                    CallLog.Calls.NUMBER,
                    CallLog.Calls.TYPE,
                    CallLog.Calls.DURATION,
                    CallLog.Calls.DATE
                ),
                null,
                null,
                CallLog.Calls.DATE + " DESC"
            )
            cursor?.use { c ->
                var count = 0
                while (c.moveToNext() && count < 100) {
                    val id = c.getString(0) ?: continue
                    val name = c.getString(1)
                    val phone = c.getString(2) ?: continue
                    val type = c.getInt(3)
                    val dur = c.getLong(4)
                    val date = c.getLong(5)
                    val dir = when (type) {
                        CallLog.Calls.INCOMING_TYPE -> "incoming"
                        CallLog.Calls.OUTGOING_TYPE -> "outgoing"
                        else -> "missed"
                    }
                    result += NativeCallLogEntry(
                        id = id,
                        name = name?.takeIf { it.isNotBlank() },
                        phone = phone,
                        direction = dir,
                        durationSec = dur,
                        timestampMs = date,
                        isSpam = IndiaFormat.isTraiSpam(phone)
                    )
                    count++
                }
            }
            result
        } catch (_: SecurityException) {
            emptyList()
        }
    }
}
