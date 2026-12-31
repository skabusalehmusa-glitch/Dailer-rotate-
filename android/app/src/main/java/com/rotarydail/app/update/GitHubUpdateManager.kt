package com.rotarydail.app.update

import android.content.Context
import android.content.Intent
import androidx.core.content.FileProvider
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import org.json.JSONObject
import java.io.File
import java.security.MessageDigest

data class ReleaseMetadata(
    val versionName: String,
    val apkDownloadUrl: String,
    val expectedSha256: String?
)

/**
 * Safe GitHub-based updater for com.rotarydail.app.
 * Downloads signed APK over HTTPS, validates SHA-256 when provided, and invokes
 * the standard Android installer via FileProvider—preserving signing identity.
 */
class GitHubUpdateManager(
    private val context: Context,
    private val githubOwner: String,
    private val githubRepo: String
) {
    private val client = OkHttpClient()

    private val _progress = MutableStateFlow(0f)
    val progress: StateFlow<Float> = _progress

    suspend fun fetchLatestRelease(): ReleaseMetadata? = withContext(Dispatchers.IO) {
        val request = Request.Builder()
            .url("https://api.github.com/repos/$githubOwner/$githubRepo/releases/latest")
            .header("Accept", "application/vnd.github+json")
            .build()

        client.newCall(request).execute().use { response ->
            if (!response.isSuccessful) return@withContext null
            val body = response.body?.string() ?: return@withContext null
            val json = JSONObject(body)
            val tag = json.optString("tag_name").removePrefix("v")
            val assets = json.optJSONArray("assets") ?: return@withContext null
            for (i in 0 until assets.length()) {
                val asset = assets.getJSONObject(i)
                val name = asset.optString("name")
                if (name.endsWith(".apk")) {
                    return@withContext ReleaseMetadata(
                        versionName = tag,
                        apkDownloadUrl = asset.optString("browser_download_url"),
                        expectedSha256 = null
                    )
                }
            }
            null
        }
    }

    suspend fun downloadAndVerifyApk(release: ReleaseMetadata): File? = withContext(Dispatchers.IO) {
        val dir = File(context.cacheDir, "updates").apply { mkdirs() }
        val target = File(dir, "rotary-dail-${release.versionName}.apk")

        val request = Request.Builder().url(release.apkDownloadUrl).build()
        client.newCall(request).execute().use { response ->
            if (!response.isSuccessful) return@withContext null
            val body = response.body ?: return@withContext null
            val total = body.contentLength().coerceAtLeast(1L)
            val digest = MessageDigest.getInstance("SHA-256")

            body.byteStream().use { input ->
                target.outputStream().use { output ->
                    val buffer = ByteArray(8192)
                    var readTotal = 0L
                    while (true) {
                        val read = input.read(buffer)
                        if (read == -1) break
                        output.write(buffer, 0, read)
                        digest.update(buffer, 0, read)
                        readTotal += read
                        _progress.value = (readTotal.toFloat() / total.toFloat()).coerceIn(0f, 1f)
                    }
                }
            }

            if (!release.expectedSha256.isNullOrBlank()) {
                val actualHex = digest.digest().joinToString("") { "%02x".format(it) }
                if (!actualHex.equals(release.expectedSha256, ignoreCase = true)) {
                    target.delete()
                    return@withContext null
                }
            }
            target
        }
    }

    fun openDirectApkDownload(apkDownloadUrl: String) {
        val intent = Intent(Intent.ACTION_VIEW, android.net.Uri.parse(apkDownloadUrl)).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
    }

    fun launchSystemInstaller(apkFile: File) {
        val uri = FileProvider.getUriForFile(
            context,
            "${context.packageName}.fileprovider",
            apkFile
        )
        val intent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, "application/vnd.android.package-archive")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
    }
}
