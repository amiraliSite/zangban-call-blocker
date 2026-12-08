package ir.zangban.callblocker

import android.Manifest
import android.app.role.RoleManager
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.ContactsContract
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme {
                Surface(modifier = Modifier.fillMaxSize()) {
                    ZangBanAndroidScreen()
                }
            }
        }
    }
}

@Composable
fun ZangBanAndroidScreen() {
    val context = LocalContext.current
    val roleManager = remember { context.getSystemService(RoleManager::class.java) }

    var hasScreeningRole by remember {
        mutableStateOf(roleManager?.isRoleHeld(RoleManager.ROLE_CALL_SCREENING) == true)
    }
    var rules by remember { mutableStateOf(RuleStorage.loadRules(context)) }
    var startTimeInput by remember { mutableStateOf("14:00") }
    var endTimeInput by remember { mutableStateOf("17:00") }

    val roleLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) {
        hasScreeningRole = roleManager?.isRoleHeld(RoleManager.ROLE_CALL_SCREENING) == true
    }

    val contactPickerLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.PickContact()
    ) { contactUri: Uri? ->
        if (contactUri == null) return@rememberLauncherForActivityResult
        val cursor = context.contentResolver.query(contactUri, null, null, null, null)
        cursor?.use { c ->
            if (c.moveToFirst()) {
                val idIdx = c.getColumnIndex(ContactsContract.Contacts._ID)
                val nameIdx = c.getColumnIndex(ContactsContract.Contacts.DISPLAY_NAME)
                val contactId = if (idIdx >= 0) c.getString(idIdx) else ""
                val displayName = if (nameIdx >= 0) c.getString(nameIdx) else "مخاطب"

                val phoneCursor = context.contentResolver.query(
                    ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                    null,
                    "${ContactsContract.CommonDataKinds.Phone.CONTACT_ID} = ?",
                    arrayOf(contactId),
                    null
                )
                phoneCursor?.use { pc ->
                    if (pc.moveToFirst()) {
                        val numIdx = pc.getColumnIndex(ContactsContract.CommonDataKinds.Phone.NUMBER)
                        val rawNum = if (numIdx >= 0) pc.getString(numIdx) else ""
                        val norm = RuleStorage.normalizePhone(rawNum)
                        if (norm.isNotEmpty()) {
                            val newRule = ContactRule(
                                id = "android_${System.currentTimeMillis()}",
                                contactName = displayName ?: "مخاطب",
                                phoneNumber = rawNum,
                                normalizedNumber = norm,
                                startTime = startTimeInput,
                                endTime = endTimeInput,
                                daysOfWeek = listOf(0, 1, 2, 3, 4, 5, 6),
                                enabled = true
                            )
                            val updated = listOf(newRule) + rules
                            rules = updated
                            RuleStorage.saveRules(context, updated)
                            Toast.makeText(context, "شماره $displayName اضافه شد", Toast.LENGTH_SHORT).show()
                        }
                    }
                }
            }
        }
    }

    val contactsPermissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) {
            contactPickerLauncher.launch(null)
        } else {
            Toast.makeText(context, "دسترسی به مخاطبین داده نشد", Toast.LENGTH_SHORT).show()
        }
    }

    val importJsonLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.OpenDocument()
    ) { uri: Uri? ->
        if (uri == null) return@rememberLauncherForActivityResult
        runCatching {
            val text = context.contentResolver.openInputStream(uri)?.bufferedReader()?.readText() ?: ""
            val imported = RuleStorage.parseRulesPayload(text)
            rules = imported
            RuleStorage.saveRules(context, imported)
            Toast.makeText(context, "${imported.size} قانون از وب‌اپ وارد شد", Toast.LENGTH_SHORT).show()
        }.onFailure {
            Toast.makeText(context, "خطا در خواندن فایل قوانین", Toast.LENGTH_SHORT).show()
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = "زنگ‌بان اندروید — کنترل بوق اشغال",
            style = MaterialTheme.typography.titleLarge,
            fontWeight = FontWeight.Bold
        )

        if (!hasScreeningRole) {
            Button(
                onClick = {
                    val intent: Intent? = roleManager?.createRequestRoleIntent(RoleManager.ROLE_CALL_SCREENING)
                    if (intent != null) roleLauncher.launch(intent)
                },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text("فعال‌سازی غربالگر تماس پیش‌فرض (الزامی)")
            }
        } else {
            Text(
                text = "وضعیت سرویس بوق اشغال: فعال روی سیستم‌عامل",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.primary
            )
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedTextField(
                value = startTimeInput,
                onValueChange = { startTimeInput = it },
                label = { Text("از ساعت (HH:MM)") },
                modifier = Modifier.weight(1f)
            )
            OutlinedTextField(
                value = endTimeInput,
                onValueChange = { endTimeInput = it },
                label = { Text("تا ساعت (HH:MM)") },
                modifier = Modifier.weight(1f)
            )
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(
                onClick = { contactsPermissionLauncher.launch(Manifest.permission.READ_CONTACTS) },
                modifier = Modifier.weight(1f)
            ) {
                Text("انتخاب از مخاطبین")
            }
            OutlinedButton(
                onClick = { importJsonLauncher.launch(arrayOf("application/json")) },
                modifier = Modifier.weight(1f)
            ) {
                Text("ورود فایل وب‌اپ")
            }
        }

        HorizontalDivider()

        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            items(rules, key = { it.id }) { rule ->
                Card(modifier = Modifier.fillMaxWidth()) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(rule.contactName, fontWeight = FontWeight.Bold)
                            Text("${rule.normalizedNumber} · ${rule.startTime} تا ${rule.endTime}")
                        }
                        Switch(
                            checked = rule.enabled,
                            onCheckedChange = { checked ->
                                val next = rules.map {
                                    if (it.id == rule.id) it.copy(enabled = checked) else it
                                }
                                rules = next
                                RuleStorage.saveRules(context, next)
                            }
                        )
                    }
                }
            }
        }
    }
}
