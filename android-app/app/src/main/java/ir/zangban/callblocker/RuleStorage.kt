package ir.zangban.callblocker

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDateTime

data class ContactRule(
    val id: String,
    val contactName: String,
    val phoneNumber: String,
    val normalizedNumber: String,
    val startTime: String,
    val endTime: String,
    val daysOfWeek: List<Int>,
    val enabled: Boolean
)

object RuleStorage {
    private const val PREFS_NAME = "zangban_prefs"
    private const val KEY_RULES_JSON = "rules_json"

    fun normalizePhone(raw: String): String {
        val latin = buildString {
            for (ch in raw.trim()) {
                when (ch) {
                    in '۰'..'۹' -> append(('0'.code + (ch - '۰')).toChar())
                    in '٠'..'٩' -> append(('0'.code + (ch - '٠')).toChar())
                    else -> append(ch)
                }
            }
        }
        val digits = latin.filter { it.isDigit() }
        if (digits.isEmpty()) return ""
        return when {
            digits.startsWith("0098") && digits.length >= 13 -> "0" + digits.substring(4)
            digits.startsWith("98") && digits.length >= 12 -> "0" + digits.substring(2)
            digits.length == 10 && digits.startsWith("9") -> "0$digits"
            else -> digits
        }
    }

    fun saveRules(context: Context, rules: List<ContactRule>) {
        val arr = JSONArray()
        for (rule in rules) {
            val obj = JSONObject().apply {
                put("id", rule.id)
                put("contactName", rule.contactName)
                put("phoneNumber", rule.phoneNumber)
                put("normalizedNumber", rule.normalizedNumber)
                put("startTime", rule.startTime)
                put("endTime", rule.endTime)
                put("daysOfWeek", JSONArray(rule.daysOfWeek))
                put("enabled", rule.enabled)
            }
            arr.put(obj)
        }
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_RULES_JSON, arr.toString())
            .apply()
    }

    fun loadRules(context: Context): List<ContactRule> {
        val raw = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString(KEY_RULES_JSON, "[]") ?: "[]"
        return parseRulesPayload(raw)
    }

    fun parseRulesPayload(jsonText: String): List<ContactRule> {
        val trimmed = jsonText.trim()
        val arr = if (trimmed.startsWith("{")) {
            JSONObject(trimmed).optJSONArray("rules") ?: JSONArray()
        } else {
            JSONArray(trimmed)
        }

        val out = mutableListOf<ContactRule>()
        for (i in 0 until arr.length()) {
            val o = arr.getJSONObject(i)
            val phone = o.optString("phoneNumber", "")
            val norm = o.optString("normalizedNumber", "").ifBlank { normalizePhone(phone) }
            if (norm.length < 4) continue

            val daysArr = o.optJSONArray("daysOfWeek")
            val days = mutableListOf<Int>()
            if (daysArr != null) {
                for (j in 0 until daysArr.length()) {
                    days.add(daysArr.getInt(j))
                }
            } else {
                days.addAll(listOf(0, 1, 2, 3, 4, 5, 6))
            }

            out.add(
                ContactRule(
                    id = o.optString("id", "rule_$i"),
                    contactName = o.optString("contactName", "مخاطب"),
                    phoneNumber = phone,
                    normalizedNumber = norm,
                    startTime = o.optString("startTime", "14:00"),
                    endTime = o.optString("endTime", "17:00"),
                    daysOfWeek = days,
                    enabled = o.optBoolean("enabled", true)
                )
            )
        }
        return out
    }

    private fun hhmmToMinutes(hhmm: String): Int {
        val parts = hhmm.split(":")
        if (parts.size != 2) return 0
        val h = parts[0].toIntOrNull()?.coerceIn(0, 23) ?: 0
        val m = parts[1].toIntOrNull()?.coerceIn(0, 59) ?: 0
        return h * 60 + m
    }

    fun shouldRejectNow(context: Context, incomingRaw: String, now: LocalDateTime = LocalDateTime.now()): Boolean {
        val normalizedIncoming = normalizePhone(incomingRaw)
        if (normalizedIncoming.isEmpty()) return false

        // Map java.time.DayOfWeek (Mon=1..Sun=7) to JS Date.getDay() (Sun=0..Sat=6)
        val jsDay = now.dayOfWeek.value % 7
        val currentMinutes = now.hour * 60 + now.minute

        val rules = loadRules(context)
        return rules.any { rule ->
            if (!rule.enabled) return@any false
            if (rule.normalizedNumber != normalizedIncoming) return@any false
            if (!rule.daysOfWeek.contains(jsDay)) return@any false

            val startMin = hhmmToMinutes(rule.startTime)
            val endMin = hhmmToMinutes(rule.endTime)
            when {
                startMin == endMin -> true
                startMin < endMin -> currentMinutes in startMin..endMin
                else -> currentMinutes >= startMin || currentMinutes <= endMin
            }
        }
    }
}
