package com.rotarydail.app.ui.screens

import android.content.Intent
import android.net.Uri
import android.telecom.Call
import android.widget.Toast
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccessTime
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Backspace
import androidx.compose.material.icons.filled.Block
import androidx.compose.material.icons.filled.CallEnd
import androidx.compose.material.icons.filled.CallMade
import androidx.compose.material.icons.filled.CallMissed
import androidx.compose.material.icons.filled.CallReceived
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Contacts
import androidx.compose.material.icons.filled.Dialpad
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.Message
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.MicOff
import androidx.compose.material.icons.filled.MoreVert
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Smartphone
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material.icons.filled.VolumeUp
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.rotarydail.app.BuildConfig
import com.rotarydail.app.audio.RotarySoundEngine
import com.rotarydail.app.data.DeviceRepositories
import com.rotarydail.app.data.IndiaFormat
import com.rotarydail.app.data.IndiaRulesState
import com.rotarydail.app.data.NativeCallLogEntry
import com.rotarydail.app.data.NativeContact
import com.rotarydail.app.telecom.ActiveCallUiState
import com.rotarydail.app.telecom.RotaryInCallService
import com.rotarydail.app.telecom.SimAccountInfo
import com.rotarydail.app.telecom.SimAccountManager
import com.rotarydail.app.ui.components.MechanicalRotaryDial
import com.rotarydail.app.update.GitHubUpdateManager
import com.rotarydail.app.update.ReleaseMetadata
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

private val ObsidianBg = Color(0xFF050507)
private val GlassSurface = Color(0x18FFFFFF)
private val GlassSurfaceStrong = Color(0x22FFFFFF)
private val GlassBorder = Color(0x2AFFFFFF)
private val GlassBorderBright = Color(0x40FFFFFF)
private val PlateBgTop = Color(0xE816161C)
private val PlateBgBottom = Color(0xF50A0A0D)
private val SheetBg = Color(0xFF0E0E13)
private val InkWhite = Color(0xFFF4F4F6)
private val InkMuted = Color(0xFFA8A8B3)
private val InkBrass = Color(0xFFF0D594)
private val EmeraldTop = Color(0xFF1F7A58)
private val EmeraldBottom = Color(0xFF0C3425)
private val CrimsonTop = Color(0xFFA03232)
private val CrimsonBottom = Color(0xFF441212)
private val AllowEmerald = Color(0xFF6EE7B7)
private val DangerRed = Color(0xFFFCA5A5)

private enum class AppTab { DIAL, RECENTS, CONTACTS }

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun RotaryDailApp(
    repos: DeviceRepositories,
    simManager: SimAccountManager,
    soundEngine: RotarySoundEngine,
    refreshTrigger: Int,
    onSendQuickSms: (phone: String, message: String) -> Unit,
    onRequestRoleDialer: () -> Unit,
    onOpenContactsInsert: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var tab by remember { mutableStateOf(AppTab.DIAL) }
    var dialed by remember { mutableStateOf("") }
    var menuOpen by remember { mutableStateOf(false) }
    var rules by remember { mutableStateOf(repos.loadRules()) }
    var contacts by remember { mutableStateOf(emptyList<NativeContact>()) }
    var callLog by remember { mutableStateOf(emptyList<NativeCallLogEntry>()) }
    var allowlistKeys by remember { mutableStateOf(repos.getAllowlist()) }
    var blockedKeys by remember { mutableStateOf(repos.getBlocked()) }
    var simAccounts by remember { mutableStateOf(emptyList<SimAccountInfo>()) }
    var pendingCallNumber by remember { mutableStateOf<String?>(null) }

    val activeCall by RotaryInCallService.callState.collectAsState()

    fun syncSoundEngine(state: IndiaRulesState) {
        soundEngine.muted = state.muteEffects
        soundEngine.rotaryVolume = state.rotaryVolume
        soundEngine.receiverVolume = state.receiverVolume
    }

    fun reloadDeviceData() {
        contacts = repos.loadContacts()
        callLog = repos.loadCallLog()
        allowlistKeys = repos.getAllowlist()
        blockedKeys = repos.getBlocked()
        simAccounts = simManager.getAvailableSimAccounts()
    }

    LaunchedEffect(Unit) {
        syncSoundEngine(rules)
        reloadDeviceData()
    }

    LaunchedEffect(refreshTrigger) {
        reloadDeviceData()
    }

    fun updateRules(next: IndiaRulesState) {
        rules = next
        repos.saveRules(next)
        syncSoundEngine(next)
    }

    val unreadMissedCount by remember(callLog, rules.missedSeenAtMs) {
        derivedStateOf {
            callLog.count { it.direction == "missed" && it.timestampMs > rules.missedSeenAtMs }
        }
    }

    val activeCarrier = if (rules.defaultSimSlot == 1) rules.sim2Carrier else rules.sim1Carrier

    fun startDial(rawNumber: String, chosenSim: SimAccountInfo? = null) {
        val target = rawNumber.trim()
        if (target.isEmpty()) {
            val lastOut = callLog.firstOrNull { it.direction == "outgoing" }
            if (lastOut != null) {
                dialed = IndiaFormat.normalize10(lastOut.phone)
                Toast.makeText(context, "Redial ready: ${lastOut.name ?: IndiaFormat.formatIndianPhone(lastOut.phone)}", Toast.LENGTH_SHORT).show()
            } else {
                Toast.makeText(context, "Dial a number first", Toast.LENGTH_SHORT).show()
            }
            return
        }

        val isEmerg = IndiaFormat.isEmergency(target)
        val hasMultiSimChoice = simAccounts.size > 1 && rules.askSimEveryCall && chosenSim == null && !isEmerg
        if (hasMultiSimChoice) {
            pendingCallNumber = target
            return
        }

        val handle = chosenSim?.handle
            ?: simAccounts.getOrNull(rules.defaultSimSlot)?.handle
            ?: simAccounts.firstOrNull()?.handle
        try {
            soundEngine.playReceiverPickup()
            simManager.placeCall(target, handle)
        } catch (_: SecurityException) {
            val intent = Intent(Intent.ACTION_DIAL, Uri.fromParts("tel", target, null))
            context.startActivity(intent)
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.radialGradient(
                    colors = listOf(Color(0xFF1A1A22), Color(0xFF0A0A0F), ObsidianBg),
                    radius = 1200f
                )
            )
            .systemBarsPadding()
    ) {
        Column(modifier = Modifier.fillMaxSize()) {
            Box(modifier = Modifier.weight(1f).fillMaxWidth()) {
                when (tab) {
                    AppTab.DIAL -> DialTab(
                        dialed = dialed,
                        activeCarrier = activeCarrier,
                        dndEnabled = rules.dndEnabled,
                        dialSpeed = rules.dialSpeed,
                        matchedName = remember(dialed, contacts) {
                            if (dialed.isEmpty()) null
                            else {
                                val k = IndiaFormat.normalize10(dialed)
                                contacts.firstOrNull { IndiaFormat.normalize10(it.phone) == k }?.name
                            }
                        },
                        soundEngine = soundEngine,
                        onOpenMenu = { menuOpen = true },
                        onDigit = { d -> if (dialed.length < 12) dialed += d },
                        onClear = { dialed = "" },
                        onDelete = { if (dialed.isNotEmpty()) dialed = dialed.dropLast(1) },
                        onCall = { startDial(dialed) },
                        onEmergencyCall = { num -> startDial(num) }
                    )

                    AppTab.RECENTS -> RecentsTab(
                        callLog = callLog,
                        unreadMissedCount = unreadMissedCount,
                        allowlistKeys = allowlistKeys,
                        blockedKeys = blockedKeys,
                        onOpenMenu = { menuOpen = true },
                        onMissedOpened = {
                            updateRules(rules.copy(missedSeenAtMs = System.currentTimeMillis()))
                        },
                        onRefresh = { reloadDeviceData() },
                        onToggleAllowlist = { phone ->
                            repos.toggleAllowlist(phone)
                            allowlistKeys = repos.getAllowlist()
                            contacts = repos.loadContacts()
                        },
                        onToggleBlock = { phone ->
                            repos.toggleBlocked(phone)
                            blockedKeys = repos.getBlocked()
                        },
                        onCall = { phone -> startDial(phone) }
                    )

                    AppTab.CONTACTS -> ContactsTab(
                        contacts = contacts,
                        allowlistKeys = allowlistKeys,
                        blockedKeys = blockedKeys,
                        onOpenMenu = { menuOpen = true },
                        onAddContact = onOpenContactsInsert,
                        onToggleAllowlist = { phone ->
                            repos.toggleAllowlist(phone)
                            allowlistKeys = repos.getAllowlist()
                            contacts = repos.loadContacts()
                        },
                        onToggleBlock = { phone ->
                            repos.toggleBlocked(phone)
                            blockedKeys = repos.getBlocked()
                        },
                        onCall = { phone -> startDial(phone) }
                    )
                }
            }

            // EXACT 3-BUTTON BOTTOM BAR: 1. Dial  2. Recents  3. Contacts
            BottomNavBar(
                activeTab = tab,
                unreadMissedCount = unreadMissedCount,
                onSelect = { tab = it }
            )
        }

        // Dual-SIM Picker Dialog
        pendingCallNumber?.let { target ->
            DualSimDialog(
                phone = target,
                simAccounts = simAccounts,
                sim1Carrier = rules.sim1Carrier,
                sim2Carrier = rules.sim2Carrier,
                onPick = { account ->
                    pendingCallNumber = null
                    startDial(target, account)
                },
                onDismiss = { pendingCallNumber = null }
            )
        }

        // Universal 3-Dot Overflow Sheet (No Settings tab or gear icon anywhere)
        if (menuOpen) {
            val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
            ModalBottomSheet(
                onDismissRequest = { menuOpen = false },
                sheetState = sheetState,
                containerColor = SheetBg,
                contentColor = InkWhite
            ) {
                OverflowControlsSheet(
                    rules = rules,
                    allowlistCount = allowlistKeys.size,
                    blockedCount = blockedKeys.size,
                    soundEngine = soundEngine,
                    onUpdateRules = { updateRules(it) },
                    onRequestRoleDialer = onRequestRoleDialer,
                    onClose = { menuOpen = false }
                )
            }
        }

        // Real Live In-Call Overlay from RotaryInCallService
        activeCall?.let { call ->
            InCallOverlay(
                call = call,
                allowlistKeys = allowlistKeys,
                soundEngine = soundEngine,
                onAnswer = {
                    soundEngine.playReceiverPickup()
                    RotaryInCallService.activeInstance?.answer()
                },
                onEnd = {
                    soundEngine.playReceiverHangup()
                    RotaryInCallService.activeInstance?.disconnect()
                },
                onDeclineWithSms = { msg ->
                    onSendQuickSms(call.phoneNumber, msg)
                    soundEngine.playReceiverHangup()
                    RotaryInCallService.activeInstance?.disconnect()
                },
                onToggleMute = {
                    RotaryInCallService.activeInstance?.toggleMute(!call.isMuted)
                },
                onToggleSpeaker = {
                    RotaryInCallService.activeInstance?.toggleSpeaker(!call.isSpeakerOn)
                },
                onToggleHold = {
                    RotaryInCallService.activeInstance?.toggleHold()
                },
                onSendDtmf = { digit ->
                    soundEngine.playDtmf(digit)
                    RotaryInCallService.activeInstance?.sendDtmf(digit)
                }
            )
        }
    }
}

@Composable
private fun DialTab(
    dialed: String,
    activeCarrier: String,
    dndEnabled: Boolean,
    dialSpeed: Float,
    matchedName: String?,
    soundEngine: RotarySoundEngine,
    onOpenMenu: () -> Unit,
    onDigit: (String) -> Unit,
    onClear: () -> Unit,
    onDelete: () -> Unit,
    onCall: () -> Unit,
    onEmergencyCall: (String) -> Unit
) {
    val emergencyLabel = IndiaFormat.emergencyNumbers.firstOrNull { it.first == dialed }?.second
    val isSpam = dialed.isNotEmpty() && IndiaFormat.isTraiSpam(dialed)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.SpaceBetween,
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        // Minimal Header: +91 · Carrier  |  3-dot button (⋮)
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    text = "+91",
                    color = InkBrass,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Medium
                )
                Text(
                    text = " · $activeCarrier" + if (dndEnabled) " · DND" else "",
                    color = InkMuted,
                    fontSize = 13.sp
                )
            }
            GlassIconButton(onClick = onOpenMenu, contentDescription = "More options") {
                Icon(Icons.Filled.MoreVert, contentDescription = null, tint = InkBrass)
            }
        }

        // Frosted Black Glass +91 Number Plate + Emergency Strip
        Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.fillMaxWidth()) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(22.dp))
                    .background(Brush.verticalGradient(listOf(PlateBgTop, PlateBgBottom)))
                    .border(1.dp, GlassBorderBright, RoundedCornerShape(22.dp))
                    .padding(horizontal = 18.dp, vertical = 14.dp),
                contentAlignment = Alignment.Center
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(
                        text = when {
                            matchedName != null -> matchedName
                            emergencyLabel != null -> emergencyLabel
                            isSpam -> "TRAI 140/160 Telemarketer Prefix"
                            else -> "India (+91)"
                        },
                        color = if (isSpam) DangerRed else InkMuted,
                        fontSize = 12.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = if (dialed.isEmpty()) "+91" else IndiaFormat.formatIndianPhone(dialed),
                        color = InkWhite,
                        fontFamily = FontFamily.Serif,
                        fontWeight = FontWeight.Bold,
                        fontSize = 33.sp,
                        letterSpacing = 1.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }

            if (dialed.isEmpty()) {
                Spacer(Modifier.height(10.dp))
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    IndiaFormat.emergencyNumbers.forEach { (num, _) ->
                        Surface(
                            onClick = { onEmergencyCall(num) },
                            shape = RoundedCornerShape(999.dp),
                            color = GlassSurface,
                            border = BorderStroke(1.dp, GlassBorder)
                        ) {
                            Text(
                                text = num,
                                color = InkMuted,
                                fontFamily = FontFamily.Monospace,
                                fontSize = 12.sp,
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                            )
                        }
                    }
                }
            } else {
                Spacer(Modifier.height(34.dp))
            }
        }

        // Authentic Brushed-Brass & Black Bakelite Mechanical Rotary Dial
        MechanicalRotaryDial(
            modifier = Modifier.size(308.dp),
            carrierLabel = activeCarrier,
            dialSpeed = dialSpeed,
            soundEngine = soundEngine,
            onDigitDialed = onDigit
        )

        // Clear · Call · Delete
        Row(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Surface(
                onClick = onClear,
                enabled = dialed.isNotEmpty(),
                shape = RoundedCornerShape(16.dp),
                color = GlassSurface,
                border = BorderStroke(1.dp, GlassBorder),
                modifier = Modifier.weight(1f).height(48.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxSize(),
                    horizontalArrangement = Arrangement.Center,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(Icons.Filled.Refresh, contentDescription = null, tint = if (dialed.isNotEmpty()) InkWhite else InkMuted.copy(alpha = 0.4f), modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Clear", color = if (dialed.isNotEmpty()) InkWhite else InkMuted.copy(alpha = 0.4f), fontSize = 13.sp)
                }
            }

            Spacer(Modifier.width(18.dp))

            Box(
                modifier = Modifier
                    .size(72.dp)
                    .clip(CircleShape)
                    .background(Brush.verticalGradient(listOf(EmeraldTop, EmeraldBottom)))
                    .border(1.5.dp, Color(0x558CF0C8), CircleShape)
                    .clickable(onClick = onCall),
                contentAlignment = Alignment.Center
            ) {
                Icon(Icons.Filled.Phone, contentDescription = "Place call", tint = Color.White, modifier = Modifier.size(30.dp))
            }

            Spacer(Modifier.width(18.dp))

            Surface(
                onClick = onDelete,
                enabled = dialed.isNotEmpty(),
                shape = RoundedCornerShape(16.dp),
                color = GlassSurface,
                border = BorderStroke(1.dp, GlassBorder),
                modifier = Modifier.weight(1f).height(48.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxSize(),
                    horizontalArrangement = Arrangement.Center,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(Icons.Filled.Backspace, contentDescription = null, tint = if (dialed.isNotEmpty()) InkWhite else InkMuted.copy(alpha = 0.4f), modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Delete", color = if (dialed.isNotEmpty()) InkWhite else InkMuted.copy(alpha = 0.4f), fontSize = 13.sp)
                }
            }
        }
    }
}

@Composable
private fun RecentsTab(
    callLog: List<NativeCallLogEntry>,
    unreadMissedCount: Int,
    allowlistKeys: Set<String>,
    blockedKeys: Set<String>,
    onOpenMenu: () -> Unit,
    onMissedOpened: () -> Unit,
    onRefresh: () -> Unit,
    onToggleAllowlist: (String) -> Unit,
    onToggleBlock: (String) -> Unit,
    onCall: (String) -> Unit
) {
    var filter by remember { mutableStateOf("all") }
    val timeFmt = remember { SimpleDateFormat("d MMM, h:mm a", Locale.getDefault()) }

    val filtered = remember(callLog, filter) {
        if (filter == "all") callLog else callLog.filter { it.direction == filter }
    }
    val totalMissed = remember(callLog) { callLog.count { it.direction == "missed" } }

    Column(modifier = Modifier.fillMaxSize()) {
        // Header
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 14.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column {
                Text("Recents", color = InkWhite, fontFamily = FontFamily.Serif, fontWeight = FontWeight.Bold, fontSize = 30.sp)
                Text("${callLog.size} calls · $totalMissed missed", color = InkMuted, fontSize = 12.sp)
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                GlassIconButton(onClick = onRefresh, contentDescription = "Refresh call log") {
                    Icon(Icons.Filled.Refresh, contentDescription = null, tint = InkWhite, modifier = Modifier.size(20.dp))
                }
                GlassIconButton(onClick = onOpenMenu, contentDescription = "More options") {
                    Icon(Icons.Filled.MoreVert, contentDescription = null, tint = InkBrass)
                }
            }
        }

        // Filter row — Missed ALWAYS displays numeric count (0 when empty/cleared)
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 6.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            FilterChipBtn("All", filter == "all") { filter = "all" }
            FilterChipBtn("Missed ($unreadMissedCount)", filter == "missed") {
                filter = "missed"
                onMissedOpened()
            }
            FilterChipBtn("Incoming", filter == "incoming") { filter = "incoming" }
            FilterChipBtn("Outgoing", filter == "outgoing") { filter = "outgoing" }
        }

        Spacer(Modifier.height(6.dp))

        if (filtered.isEmpty()) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp)
                    .clip(RoundedCornerShape(20.dp))
                    .background(GlassSurface)
                    .border(1.dp, GlassBorder, RoundedCornerShape(20.dp))
                    .padding(28.dp),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = if (filter == "missed") "No missed calls (0)." else "No call records in this view.",
                    color = InkMuted,
                    fontSize = 14.sp
                )
            }
        } else {
            LazyColumn(
                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                items(filtered, key = { it.id }) { entry ->
                    val norm = IndiaFormat.normalize10(entry.phone)
                    val isAllowed = allowlistKeys.contains(norm)
                    val isBlocked = blockedKeys.contains(norm)
                    val dirIcon = when (entry.direction) {
                        "incoming" -> Icons.Filled.CallReceived
                        "outgoing" -> Icons.Filled.CallMade
                        else -> Icons.Filled.CallMissed
                    }
                    val dirColor = when (entry.direction) {
                        "incoming" -> AllowEmerald
                        "outgoing" -> InkBrass
                        else -> DangerRed
                    }

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(20.dp))
                            .background(GlassSurface)
                            .border(1.dp, GlassBorder, RoundedCornerShape(20.dp))
                            .padding(horizontal = 12.dp, vertical = 12.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Box(
                            modifier = Modifier
                                .size(38.dp)
                                .clip(CircleShape)
                                .background(Color(0x40000000))
                                .border(1.dp, GlassBorder, CircleShape),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(dirIcon, contentDescription = null, tint = dirColor, modifier = Modifier.size(18.dp))
                        }

                        Spacer(Modifier.width(10.dp))

                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = entry.name ?: IndiaFormat.formatIndianPhone(entry.phone),
                                color = if (entry.direction == "missed") DangerRed else InkWhite,
                                fontFamily = FontFamily.Serif,
                                fontWeight = FontWeight.Bold,
                                fontSize = 18.sp,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                text = buildString {
                                    if (entry.durationSec > 0L) {
                                        append(IndiaFormat.formatDuration(entry.durationSec))
                                        append(" · ")
                                    }
                                    append(timeFmt.format(Date(entry.timestampMs)))
                                },
                                color = InkMuted,
                                fontSize = 11.sp,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            if (isAllowed || isBlocked || entry.isSpam) {
                                Text(
                                    text = when {
                                        isAllowed -> "Allowlisted"
                                        isBlocked -> "Blocked"
                                        else -> "Possible Spam (140/160)"
                                    },
                                    color = when {
                                        isAllowed -> AllowEmerald
                                        isBlocked -> DangerRed
                                        else -> InkBrass
                                    },
                                    fontSize = 11.sp
                                )
                            }
                        }

                        IconButton(onClick = { onToggleAllowlist(entry.phone) }, modifier = Modifier.size(36.dp)) {
                            Icon(
                                Icons.Filled.VerifiedUser,
                                contentDescription = "Toggle allowlist",
                                tint = if (isAllowed) AllowEmerald else InkMuted,
                                modifier = Modifier.size(18.dp)
                            )
                        }
                        IconButton(onClick = { onToggleBlock(entry.phone) }, modifier = Modifier.size(36.dp)) {
                            Icon(
                                Icons.Filled.Block,
                                contentDescription = "Toggle block",
                                tint = if (isBlocked) DangerRed else InkMuted,
                                modifier = Modifier.size(18.dp)
                            )
                        }
                        Box(
                            modifier = Modifier
                                .size(38.dp)
                                .clip(CircleShape)
                                .background(Brush.verticalGradient(listOf(EmeraldTop, EmeraldBottom)))
                                .clickable { onCall(entry.phone) },
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(Icons.Filled.Phone, contentDescription = "Call", tint = Color.White, modifier = Modifier.size(17.dp))
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun ContactsTab(
    contacts: List<NativeContact>,
    allowlistKeys: Set<String>,
    blockedKeys: Set<String>,
    onOpenMenu: () -> Unit,
    onAddContact: () -> Unit,
    onToggleAllowlist: (String) -> Unit,
    onToggleBlock: (String) -> Unit,
    onCall: (String) -> Unit
) {
    var query by remember { mutableStateOf("") }
    var filterMode by remember { mutableStateOf("all") }

    val allowCount = remember(contacts, allowlistKeys) {
        contacts.count { allowlistKeys.contains(IndiaFormat.normalize10(it.phone)) }
    }

    val filtered = remember(contacts, allowlistKeys, query, filterMode) {
        val q = query.trim().lowercase(Locale.getDefault())
        contacts.filter { c ->
            val allowed = allowlistKeys.contains(IndiaFormat.normalize10(c.phone))
            (filterMode != "allowlist" || allowed) &&
                (q.isEmpty() || c.name.lowercase(Locale.getDefault()).contains(q) || c.phone.contains(q))
        }
    }

    Column(modifier = Modifier.fillMaxSize()) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 14.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column {
                Text("Contacts", color = InkWhite, fontFamily = FontFamily.Serif, fontWeight = FontWeight.Bold, fontSize = 30.sp)
                Text("${contacts.size} saved · $allowCount allowlisted", color = InkMuted, fontSize = 12.sp)
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                GlassIconButton(onClick = onAddContact, contentDescription = "Add contact") {
                    Icon(Icons.Filled.Add, contentDescription = null, tint = InkWhite)
                }
                GlassIconButton(onClick = onOpenMenu, contentDescription = "More options") {
                    Icon(Icons.Filled.MoreVert, contentDescription = null, tint = InkBrass)
                }
            }
        }

        Column(modifier = Modifier.padding(horizontal = 16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            OutlinedTextField(
                value = query,
                onValueChange = { query = it },
                placeholder = { Text("Search name or +91 number", color = InkMuted, fontSize = 13.sp) },
                leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null, tint = InkMuted) },
                singleLine = true,
                shape = RoundedCornerShape(14.dp),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = InkBrass,
                    unfocusedBorderColor = GlassBorder,
                    focusedTextColor = InkWhite,
                    unfocusedTextColor = InkWhite,
                    focusedContainerColor = Color(0x45000000),
                    unfocusedContainerColor = Color(0x45000000)
                ),
                modifier = Modifier.fillMaxWidth()
            )
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChipBtn("All (${contacts.size})", filterMode == "all") { filterMode = "all" }
                FilterChipBtn("Allowlist ($allowCount)", filterMode == "allowlist") { filterMode = "allowlist" }
            }
        }

        Spacer(Modifier.height(10.dp))

        if (filtered.isEmpty()) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp)
                    .clip(RoundedCornerShape(20.dp))
                    .background(GlassSurface)
                    .border(1.dp, GlassBorder, RoundedCornerShape(20.dp))
                    .padding(28.dp),
                contentAlignment = Alignment.Center
            ) {
                Text("No matching contacts.", color = InkMuted, fontSize = 14.sp)
            }
        } else {
            LazyColumn(
                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 4.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                items(filtered, key = { it.id + it.phone }) { contact ->
                    val key = IndiaFormat.normalize10(contact.phone)
                    val isAllowed = allowlistKeys.contains(key)
                    val isBlocked = blockedKeys.contains(key)
                    val initials = contact.name.split(" ")
                        .mapNotNull { it.firstOrNull()?.uppercaseChar()?.toString() }
                        .take(2)
                        .joinToString("")

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(20.dp))
                            .background(GlassSurface)
                            .border(1.dp, GlassBorder, RoundedCornerShape(20.dp))
                            .padding(horizontal = 12.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Box(
                            modifier = Modifier
                                .size(42.dp)
                                .clip(CircleShape)
                                .background(Color(0x55000000))
                                .border(1.dp, GlassBorder, CircleShape),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(initials.ifBlank { "?" }, color = InkBrass, fontFamily = FontFamily.Serif, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                        }
                        Spacer(Modifier.width(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text(
                                    text = contact.name,
                                    color = InkWhite,
                                    fontFamily = FontFamily.Serif,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 18.sp,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                    modifier = Modifier.weight(1f, fill = false)
                                )
                                if (isAllowed) {
                                    Spacer(Modifier.width(6.dp))
                                    Icon(Icons.Filled.VerifiedUser, contentDescription = "Allowlisted", tint = AllowEmerald, modifier = Modifier.size(14.dp))
                                }
                            }
                            Text(
                                text = IndiaFormat.formatIndianPhone(contact.phone) + if (isBlocked) " · Blocked" else "",
                                color = if (isBlocked) DangerRed else InkMuted,
                                fontFamily = FontFamily.Monospace,
                                fontSize = 11.sp,
                                maxLines = 1
                            )
                        }
                        IconButton(onClick = { onToggleAllowlist(contact.phone) }, modifier = Modifier.size(36.dp)) {
                            Icon(Icons.Filled.VerifiedUser, contentDescription = "Allowlist", tint = if (isAllowed) AllowEmerald else InkMuted, modifier = Modifier.size(18.dp))
                        }
                        IconButton(onClick = { onToggleBlock(contact.phone) }, modifier = Modifier.size(36.dp)) {
                            Icon(Icons.Filled.Block, contentDescription = "Block", tint = if (isBlocked) DangerRed else InkMuted, modifier = Modifier.size(18.dp))
                        }
                        Box(
                            modifier = Modifier
                                .size(38.dp)
                                .clip(CircleShape)
                                .background(Brush.verticalGradient(listOf(EmeraldTop, EmeraldBottom)))
                                .clickable { onCall(contact.phone) },
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(Icons.Filled.Phone, contentDescription = "Call", tint = Color.White, modifier = Modifier.size(17.dp))
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun BottomNavBar(
    activeTab: AppTab,
    unreadMissedCount: Int,
    onSelect: (AppTab) -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 12.dp, vertical = 10.dp)
            .clip(RoundedCornerShape(22.dp))
            .background(Color(0xDD111116))
            .border(1.dp, GlassBorder, RoundedCornerShape(22.dp))
            .padding(6.dp),
        horizontalArrangement = Arrangement.spacedBy(6.dp)
    ) {
        NavItem(
            label = "Dial",
            icon = Icons.Filled.Phone,
            selected = activeTab == AppTab.DIAL,
            modifier = Modifier.weight(1f),
            onClick = { onSelect(AppTab.DIAL) }
        )
        NavItem(
            label = if (unreadMissedCount > 0) "Recents ($unreadMissedCount)" else "Recents",
            icon = Icons.Filled.AccessTime,
            selected = activeTab == AppTab.RECENTS,
            modifier = Modifier.weight(1f),
            onClick = { onSelect(AppTab.RECENTS) }
        )
        NavItem(
            label = "Contacts",
            icon = Icons.Filled.Contacts,
            selected = activeTab == AppTab.CONTACTS,
            modifier = Modifier.weight(1f),
            onClick = { onSelect(AppTab.CONTACTS) }
        )
    }
}

@Composable
private fun NavItem(
    label: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    selected: Boolean,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(16.dp))
            .background(if (selected) GlassSurfaceStrong else Color.Transparent)
            .border(1.dp, if (selected) GlassBorderBright else Color.Transparent, RoundedCornerShape(16.dp))
            .clickable(onClick = onClick)
            .padding(vertical = 8.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Icon(icon, contentDescription = null, tint = if (selected) Color.White else InkMuted, modifier = Modifier.size(20.dp))
        Spacer(Modifier.height(2.dp))
        Text(
            text = label,
            color = if (selected) Color.White else InkMuted,
            fontSize = 11.sp,
            fontWeight = FontWeight.Medium,
            maxLines = 1
        )
    }
}

@Composable
private fun OverflowControlsSheet(
    rules: IndiaRulesState,
    allowlistCount: Int,
    blockedCount: Int,
    soundEngine: RotarySoundEngine,
    onUpdateRules: (IndiaRulesState) -> Unit,
    onRequestRoleDialer: () -> Unit,
    onClose: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var ownerInput by remember { mutableStateOf(rules.githubOwner) }
    var repoInput by remember { mutableStateOf(rules.githubRepo) }
    var updateStatus by remember { mutableStateOf("") }
    var latestRelease by remember { mutableStateOf<ReleaseMetadata?>(null) }
    var downloadProgress by remember { mutableFloatStateOf(0f) }
    var downloading by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp)
            .padding(bottom = 32.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column {
                Text("Controls & Protection", color = InkWhite, fontFamily = FontFamily.Serif, fontWeight = FontWeight.Bold, fontSize = 24.sp)
                Text("${BuildConfig.APPLICATION_ID} · +91 India", color = InkMuted, fontFamily = FontFamily.Monospace, fontSize = 11.sp)
            }
            GlassIconButton(onClick = onClose, contentDescription = "Close") {
                Icon(Icons.Filled.Close, contentDescription = null, tint = InkWhite)
            }
        }

        // Default Dialer Role Card
        GlassCard {
            Text("Default Phone App", color = InkWhite, fontFamily = FontFamily.Serif, fontWeight = FontWeight.Bold, fontSize = 18.sp)
            Text("Set Rotary dail as your Android default calling app for real SIM calls and screening.", color = InkMuted, fontSize = 12.sp)
            Button(
                onClick = onRequestRoleDialer,
                colors = ButtonDefaults.buttonColors(containerColor = Color.White, contentColor = Color.Black),
                shape = RoundedCornerShape(12.dp)
            ) {
                Text("Set Default Dialer", fontSize = 12.sp, fontWeight = FontWeight.Medium)
            }
        }

        // India Call Protection
        GlassCard {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text("India Call Protection", color = InkWhite, fontFamily = FontFamily.Serif, fontWeight = FontWeight.Bold, fontSize = 19.sp)
                Text("$allowlistCount allowed · $blockedCount blocked", color = InkMuted, fontSize = 11.sp)
            }
            RuleSwitchRow("Block unknown numbers", "Silence callers not saved in Contacts", rules.blockUnknown) {
                onUpdateRules(rules.copy(blockUnknown = it))
            }
            RuleSwitchRow("Block private / hidden ID", "Reject callers with withheld number", rules.blockPrivate) {
                onUpdateRules(rules.copy(blockPrivate = it))
            }
            RuleSwitchRow("Block +91 140 / 160 spam", "TRAI telemarketing & promotional series", rules.blockSpamPrefixes) {
                onUpdateRules(rules.copy(blockSpamPrefixes = it))
            }
            RuleSwitchRow("DND quiet hours schedule", "Only Allowlist & 112/100/108/101 ring through", rules.dndEnabled) {
                onUpdateRules(rules.copy(dndEnabled = it))
            }
            if (rules.dndEnabled) {
                Text(
                    text = "Window: ${formatMin(rules.dndStartMin)} – ${formatMin(rules.dndEndMin)}",
                    color = InkBrass,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 12.sp
                )
            }
        }

        // Dual-SIM Carriers
        GlassCard {
            Text("Dual-SIM Carriers", color = InkWhite, fontFamily = FontFamily.Serif, fontWeight = FontWeight.Bold, fontSize = 19.sp)
            Text("SIM 1 Carrier", color = InkMuted, fontSize = 11.sp)
            CarrierSelectorRow(rules.sim1Carrier) { onUpdateRules(rules.copy(sim1Carrier = it)) }
            Text("SIM 2 Carrier", color = InkMuted, fontSize = 11.sp)
            CarrierSelectorRow(rules.sim2Carrier) { onUpdateRules(rules.copy(sim2Carrier = it)) }
            RuleSwitchRow("Ask SIM on every call", "Show carrier chooser before dialing", rules.askSimEveryCall) {
                onUpdateRules(rules.copy(askSimEveryCall = it))
            }
        }

        // Rotary Sound & Feel
        GlassCard {
            Text("Rotary Sound & Feel", color = InkWhite, fontFamily = FontFamily.Serif, fontWeight = FontWeight.Bold, fontSize = 19.sp)
            RuleSwitchRow("Mute mechanical effects", "Silence rotary clicks, whir, and cradle sound", rules.muteEffects) {
                onUpdateRules(rules.copy(muteEffects = it))
            }
            Text("Rotary Click & Spring (${(rules.rotaryVolume * 100).toInt()}%)", color = InkMuted, fontSize = 12.sp)
            Slider(
                value = rules.rotaryVolume,
                onValueChange = { onUpdateRules(rules.copy(rotaryVolume = it)) },
                colors = SliderDefaults.colors(thumbColor = Color.White, activeTrackColor = Color.White)
            )
            Text("Receiver Pickup / Hang-Up (${(rules.receiverVolume * 100).toInt()}%)", color = InkMuted, fontSize = 12.sp)
            Slider(
                value = rules.receiverVolume,
                onValueChange = { onUpdateRules(rules.copy(receiverVolume = it)) },
                colors = SliderDefaults.colors(thumbColor = Color.White, activeTrackColor = Color.White)
            )
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChipBtn("Click", false) { soundEngine.playReturnPulse() }
                FilterChipBtn("Pickup", false) { soundEngine.playReceiverPickup() }
                FilterChipBtn("Hang-Up", false) { soundEngine.playReceiverHangup() }
            }
            Text("Dial Return Speed (${"%.1f".format(rules.dialSpeed)}x)", color = InkMuted, fontSize = 12.sp)
            Slider(
                value = rules.dialSpeed,
                onValueChange = { onUpdateRules(rules.copy(dialSpeed = it)) },
                valueRange = 0.6f..1.5f,
                colors = SliderDefaults.colors(thumbColor = Color.White, activeTrackColor = Color.White)
            )
        }

        // Direct GitHub APK Updates (Latest Release .apk, not zip)
        GlassCard {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Filled.Smartphone, contentDescription = null, tint = InkBrass, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Android & Updates", color = InkWhite, fontFamily = FontFamily.Serif, fontWeight = FontWeight.Bold, fontSize = 19.sp)
                }
                Text("v${BuildConfig.VERSION_NAME}", color = InkMuted, fontFamily = FontFamily.Monospace, fontSize = 11.sp)
            }
            Text(
                "Checks your GitHub Latest Release for the direct Rotary-dail .apk asset (not a zip file).",
                color = InkMuted,
                fontSize = 12.sp
            )
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = ownerInput,
                    onValueChange = { ownerInput = it },
                    label = { Text("GitHub owner", fontSize = 11.sp) },
                    singleLine = true,
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = InkBrass,
                        unfocusedBorderColor = GlassBorder,
                        focusedTextColor = InkWhite,
                        unfocusedTextColor = InkWhite
                    ),
                    modifier = Modifier.weight(1f)
                )
                OutlinedTextField(
                    value = repoInput,
                    onValueChange = { repoInput = it },
                    label = { Text("Repo name", fontSize = 11.sp) },
                    singleLine = true,
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = InkBrass,
                        unfocusedBorderColor = GlassBorder,
                        focusedTextColor = InkWhite,
                        unfocusedTextColor = InkWhite
                    ),
                    modifier = Modifier.weight(1f)
                )
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(
                    onClick = {
                        val o = ownerInput.trim()
                        val r = repoInput.trim()
                        if (o.isEmpty() || r.isEmpty()) {
                            updateStatus = "Enter your GitHub owner and repo name first."
                        } else {
                            onUpdateRules(rules.copy(githubOwner = o, githubRepo = r))
                            updateStatus = "Checking GitHub Latest Release…"
                            scope.launch {
                                val mgr = GitHubUpdateManager(context, o, r)
                                val rel = runCatching { mgr.fetchLatestRelease() }.getOrNull()
                                latestRelease = rel
                                updateStatus = when {
                                    rel == null -> "No .apk asset found on Latest Release."
                                    rel.versionName == BuildConfig.VERSION_NAME -> "Up to date on v${BuildConfig.VERSION_NAME}."
                                    else -> "Update found: v${rel.versionName} (.apk ready)"
                                }
                            }
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = GlassSurfaceStrong, contentColor = InkWhite),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Text("Check GitHub", fontSize = 12.sp)
                }

                if (latestRelease != null && !downloading) {
                    Button(
                        onClick = {
                            val rel = latestRelease
                            if (rel != null) {
                                downloading = true
                                downloadProgress = 0f
                                scope.launch {
                                    val mgr = GitHubUpdateManager(context, ownerInput.trim(), repoInput.trim())
                                    val progJob = launch {
                                        mgr.progress.collect { downloadProgress = it }
                                    }
                                    val apk = runCatching { mgr.downloadAndVerifyApk(rel) }.getOrNull()
                                    progJob.cancel()
                                    downloading = false
                                    if (apk != null) {
                                        updateStatus = "Opening Android installer…"
                                        mgr.launchSystemInstaller(apk)
                                    } else {
                                        updateStatus = "Download failed. Try again."
                                    }
                                }
                            }
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = EmeraldTop, contentColor = Color.White),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Icon(Icons.Filled.Download, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Install APK", fontSize = 12.sp)
                    }
                }
            }
            if (downloading) {
                LinearProgressIndicator(
                    progress = { downloadProgress },
                    modifier = Modifier.fillMaxWidth().height(6.dp).clip(RoundedCornerShape(4.dp)),
                    color = Color.White,
                    trackColor = GlassSurface
                )
            }
            if (updateStatus.isNotEmpty()) {
                Text(updateStatus, color = InkBrass, fontSize = 12.sp)
            }
        }
    }
}

@Composable
private fun InCallOverlay(
    call: ActiveCallUiState,
    allowlistKeys: Set<String>,
    soundEngine: RotarySoundEngine,
    onAnswer: () -> Unit,
    onEnd: () -> Unit,
    onDeclineWithSms: (String) -> Unit,
    onToggleMute: () -> Unit,
    onToggleSpeaker: () -> Unit,
    onToggleHold: () -> Unit,
    onSendDtmf: (Char) -> Unit
) {
    var smsOpen by remember { mutableStateOf(false) }
    var smsLang by remember { mutableStateOf("EN") }
    var dtmfOpen by remember { mutableStateOf(false) }
    var dtmfDigits by remember { mutableStateOf("") }
    var elapsedSec by remember { mutableLongStateOf(0L) }

    val isIncoming = call.state == Call.STATE_RINGING
    val isActive = call.state == Call.STATE_ACTIVE || call.state == Call.STATE_HOLDING
    val isAllowed = allowlistKeys.contains(IndiaFormat.normalize10(call.phoneNumber))
    val isSpam = IndiaFormat.isTraiSpam(call.phoneNumber)

    LaunchedEffect(call.state, call.connectedTimeMs) {
        while (call.state == Call.STATE_ACTIVE && call.connectedTimeMs > 0L) {
            elapsedSec = ((System.currentTimeMillis() - call.connectedTimeMs) / 1000L).coerceAtLeast(0L)
            delay(1000L)
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(Color(0xFF14141A), ObsidianBg)))
            .padding(22.dp)
    ) {
        Column(
            modifier = Modifier.fillMaxSize(),
            verticalArrangement = Arrangement.SpaceBetween,
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            // Caller Plate
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 24.dp)
                    .clip(RoundedCornerShape(24.dp))
                    .background(Brush.verticalGradient(listOf(PlateBgTop, PlateBgBottom)))
                    .border(1.dp, GlassBorderBright, RoundedCornerShape(24.dp))
                    .padding(24.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Text(
                    text = when {
                        isIncoming -> "Incoming Call"
                        call.isOnHold -> "On Hold"
                        isActive -> IndiaFormat.formatDuration(elapsedSec)
                        else -> "Calling…"
                    },
                    color = InkMuted,
                    fontSize = 13.sp
                )
                Spacer(Modifier.height(8.dp))
                Text(
                    text = IndiaFormat.formatIndianPhone(call.phoneNumber),
                    color = InkWhite,
                    fontFamily = FontFamily.Serif,
                    fontWeight = FontWeight.Bold,
                    fontSize = 30.sp,
                    textAlign = TextAlign.Center
                )
                if (isAllowed) {
                    Spacer(Modifier.height(8.dp))
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Filled.VerifiedUser, contentDescription = null, tint = AllowEmerald, modifier = Modifier.size(14.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Allowlist Caller", color = AllowEmerald, fontSize = 12.sp)
                    }
                }
                if (isSpam) {
                    Spacer(Modifier.height(8.dp))
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Filled.Warning, contentDescription = null, tint = DangerRed, modifier = Modifier.size(14.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Possible Spam (+91 140/160)", color = DangerRed, fontSize = 12.sp)
                    }
                }
            }

            // Center Dynamic Panel (SMS templates, DTMF keypad, or call controls)
            when {
                isIncoming && smsOpen -> {
                    GlassCard {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                FilterChipBtn("English", smsLang == "EN") { smsLang = "EN" }
                                FilterChipBtn("हिन्दी", smsLang == "HI") { smsLang = "HI" }
                            }
                            GlassIconButton(onClick = { smsOpen = false }, contentDescription = "Close SMS") {
                                Icon(Icons.Filled.Close, contentDescription = null, tint = InkWhite)
                            }
                        }
                        IndiaFormat.smsTemplates.filter { it.lang == smsLang }.forEach { tpl ->
                            Surface(
                                onClick = { onDeclineWithSms(tpl.text) },
                                shape = RoundedCornerShape(12.dp),
                                color = GlassSurfaceStrong,
                                border = BorderStroke(1.dp, GlassBorder),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Text(tpl.text, color = InkWhite, fontSize = 13.sp, modifier = Modifier.padding(12.dp))
                            }
                        }
                    }
                }

                isActive && dtmfOpen -> {
                    val keys = listOf("1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#")
                    GlassCard {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text(dtmfDigits.ifEmpty { "DTMF" }, color = InkWhite, fontFamily = FontFamily.Monospace, fontSize = 14.sp)
                            Text("Hide", color = InkBrass, fontSize = 12.sp, modifier = Modifier.clickable { dtmfOpen = false })
                        }
                        keys.chunked(3).forEach { row ->
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                row.forEach { k ->
                                    Surface(
                                        onClick = {
                                            dtmfDigits = (dtmfDigits + k).takeLast(14)
                                            onSendDtmf(k.first())
                                        },
                                        shape = RoundedCornerShape(12.dp),
                                        color = GlassSurfaceStrong,
                                        border = BorderStroke(1.dp, GlassBorder),
                                        modifier = Modifier.weight(1f).height(52.dp)
                                    ) {
                                        Box(contentAlignment = Alignment.Center) {
                                            Text(k, color = InkWhite, fontFamily = FontFamily.Serif, fontWeight = FontWeight.Bold, fontSize = 24.sp)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                !isIncoming -> {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        CallControlTile(if (call.isMuted) Icons.Filled.MicOff else Icons.Filled.Mic, if (call.isMuted) "Muted" else "Mute", call.isMuted, Modifier.weight(1f), onToggleMute)
                        CallControlTile(Icons.Filled.VolumeUp, "Speaker", call.isSpeakerOn, Modifier.weight(1f), onToggleSpeaker)
                        CallControlTile(if (call.isOnHold) Icons.Filled.PlayArrow else Icons.Filled.Pause, if (call.isOnHold) "Resume" else "Hold", call.isOnHold, Modifier.weight(1f), onToggleHold)
                        CallControlTile(Icons.Filled.Dialpad, "Keypad", dtmfOpen, Modifier.weight(1f)) {
                            soundEngine.playWindClick()
                            dtmfOpen = !dtmfOpen
                        }
                    }
                }
            }

            // Bottom Answer / Decline / End Actions
            Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(16.dp)) {
                if (isIncoming && !smsOpen) {
                    Surface(
                        onClick = { smsOpen = true },
                        shape = RoundedCornerShape(999.dp),
                        color = GlassSurfaceStrong,
                        border = BorderStroke(1.dp, GlassBorder)
                    ) {
                        Row(modifier = Modifier.padding(horizontal = 18.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Filled.Message, contentDescription = null, tint = InkBrass, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(8.dp))
                            Text("Decline with SMS (EN / हिं)", color = InkWhite, fontSize = 13.sp)
                        }
                    }
                }

                Row(horizontalArrangement = Arrangement.spacedBy(32.dp), verticalAlignment = Alignment.CenterVertically) {
                    if (isIncoming) {
                        Box(
                            modifier = Modifier
                                .size(70.dp)
                                .clip(CircleShape)
                                .background(Brush.verticalGradient(listOf(CrimsonTop, CrimsonBottom)))
                                .border(1.5.dp, Color(0x55F08080), CircleShape)
                                .clickable(onClick = onEnd),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(Icons.Filled.CallEnd, contentDescription = "Decline", tint = Color.White, modifier = Modifier.size(28.dp))
                        }
                        Box(
                            modifier = Modifier
                                .size(70.dp)
                                .clip(CircleShape)
                                .background(Brush.verticalGradient(listOf(EmeraldTop, EmeraldBottom)))
                                .border(1.5.dp, Color(0x558CF0C8), CircleShape)
                                .clickable(onClick = onAnswer),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(Icons.Filled.Phone, contentDescription = "Answer", tint = Color.White, modifier = Modifier.size(28.dp))
                        }
                    } else {
                        Box(
                            modifier = Modifier
                                .height(60.dp)
                                .width(156.dp)
                                .clip(RoundedCornerShape(999.dp))
                                .background(Brush.verticalGradient(listOf(CrimsonTop, CrimsonBottom)))
                                .border(1.5.dp, Color(0x55F08080), RoundedCornerShape(999.dp))
                                .clickable(onClick = onEnd),
                            contentAlignment = Alignment.Center
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Filled.CallEnd, contentDescription = null, tint = Color.White, modifier = Modifier.size(20.dp))
                                Spacer(Modifier.width(8.dp))
                                Text("End Call", color = Color.White, fontSize = 14.sp, fontWeight = FontWeight.Medium)
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun DualSimDialog(
    phone: String,
    simAccounts: List<SimAccountInfo>,
    sim1Carrier: String,
    sim2Carrier: String,
    onPick: (SimAccountInfo) -> Unit,
    onDismiss: () -> Unit
) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xAA000000))
            .clickable(onClick = onDismiss)
            .padding(24.dp),
        contentAlignment = Alignment.Center
    ) {
        GlassCard(modifier = Modifier.fillMaxWidth().clickable(enabled = false) {}) {
            Text("Choose SIM", color = InkWhite, fontFamily = FontFamily.Serif, fontWeight = FontWeight.Bold, fontSize = 22.sp)
            Text(IndiaFormat.formatIndianPhone(phone), color = InkMuted, fontFamily = FontFamily.Monospace, fontSize = 13.sp)
            simAccounts.forEachIndexed { idx, sim ->
                val fallbackLabel = if (idx == 0) sim1Carrier else sim2Carrier
                Surface(
                    onClick = { onPick(sim) },
                    shape = RoundedCornerShape(14.dp),
                    color = GlassSurfaceStrong,
                    border = BorderStroke(1.dp, GlassBorder),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier.padding(14.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text("SIM ${idx + 1} · ${sim.label.ifBlank { fallbackLabel }}", color = InkWhite, fontSize = 14.sp, fontWeight = FontWeight.Medium)
                            Text("Cellular call via Android Telecom", color = InkMuted, fontSize = 11.sp)
                        }
                        Icon(Icons.Filled.Phone, contentDescription = null, tint = AllowEmerald, modifier = Modifier.size(18.dp))
                    }
                }
            }
        }
    }
}

@Composable
private fun GlassCard(modifier: Modifier = Modifier, content: @Composable ColumnScope.() -> Unit) {
    Column(
        modifier = modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(20.dp))
            .background(GlassSurface)
            .border(1.dp, GlassBorder, RoundedCornerShape(20.dp))
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
        content = content
    )
}

@Composable
private fun GlassIconButton(onClick: () -> Unit, contentDescription: String, content: @Composable () -> Unit) {
    Surface(
        onClick = onClick,
        shape = RoundedCornerShape(12.dp),
        color = GlassSurface,
        border = BorderStroke(1.dp, GlassBorder),
        modifier = Modifier.size(40.dp)
    ) {
        Box(contentAlignment = Alignment.Center) { content() }
    }
}

@Composable
private fun FilterChipBtn(label: String, selected: Boolean, onClick: () -> Unit) {
    Surface(
        onClick = onClick,
        shape = RoundedCornerShape(10.dp),
        color = if (selected) Color.White else GlassSurface,
        border = BorderStroke(1.dp, if (selected) Color.White else GlassBorder)
    ) {
        Text(
            text = label,
            color = if (selected) Color(0xFF09090B) else InkWhite,
            fontSize = 12.sp,
            fontWeight = FontWeight.Medium,
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp),
            maxLines = 1
        )
    }
}

@Composable
private fun CarrierSelectorRow(selected: String, onSelect: (String) -> Unit) {
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        IndiaFormat.indianCarriers.forEach { carrier ->
            FilterChipBtn(carrier, selected == carrier) { onSelect(carrier) }
        }
    }
}

@Composable
private fun RuleSwitchRow(title: String, desc: String, checked: Boolean, onCheckedChange: (Boolean) -> Unit) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f).padding(end = 12.dp)) {
            Text(title, color = InkWhite, fontSize = 14.sp)
            Text(desc, color = InkMuted, fontSize = 11.sp)
        }
        Switch(
            checked = checked,
            onCheckedChange = onCheckedChange,
            colors = SwitchDefaults.colors(
                checkedThumbColor = Color(0xFF09090B),
                checkedTrackColor = Color.White,
                uncheckedThumbColor = InkWhite,
                uncheckedTrackColor = Color(0x45000000)
            )
        )
    }
}

@Composable
private fun CallControlTile(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    label: String,
    active: Boolean,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    Column(
        modifier = modifier
            .height(74.dp)
            .clip(RoundedCornerShape(18.dp))
            .background(if (active) GlassSurfaceStrong else GlassSurface)
            .border(1.dp, if (active) GlassBorderBright else GlassBorder, RoundedCornerShape(18.dp))
            .clickable(onClick = onClick),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Icon(icon, contentDescription = null, tint = if (active) Color.White else InkMuted, modifier = Modifier.size(22.dp))
        Spacer(Modifier.height(4.dp))
        Text(label, color = if (active) Color.White else InkMuted, fontSize = 11.sp)
    }
}

private fun formatMin(totalMinutes: Int): String {
    val h = (totalMinutes / 60).coerceIn(0, 23)
    val m = (totalMinutes % 60).coerceIn(0, 59)
    return "%02d:%02d".format(h, m)
}
