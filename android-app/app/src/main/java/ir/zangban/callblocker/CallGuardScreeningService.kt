package ir.zangban.callblocker

import android.telecom.Call
import android.telecom.CallScreeningService

class CallGuardScreeningService : CallScreeningService() {
    override fun onScreenCall(callDetails: Call.Details) {
        val rawIncoming = callDetails.handle?.schemeSpecificPart ?: ""
        val reject = RuleStorage.shouldRejectNow(applicationContext, rawIncoming)

        val response = CallResponse.Builder()
            .setDisallowCall(reject)
            .setRejectCall(reject) // Caller hears busy tone / immediate call rejection
            .setSkipCallLog(false)
            .setSkipNotification(reject)
            .build()

        respondToCall(callDetails, response)
    }
}
