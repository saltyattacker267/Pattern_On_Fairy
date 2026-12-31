package com.patternonfairy.prototype;

import android.content.Context;
import android.media.AudioDeviceCallback;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.WindowManager;
import androidx.activity.EdgeToEdge;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(AudioOutput.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            // 카메라 구멍 옆까지 화면을 쓴다. 게임은 css의 safe-area 여백으로 피한다
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }
        // 휴대폰 글자 크기 설정 때문에 메뉴 글자가 넘치지 않게 한다
        getBridge().getWebView().getSettings().setTextZoom(100);
        hideBars();
    }

    // 다른 앱이나 키보드에서 돌아올 때마다 다시 숨긴다
    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideBars();
    }

    // 상태 표시줄과 내비게이션 바 숨김. 가장자리를 밀면 잠깐 나타났다 사라지므로 패턴을 긋다가 뒤로 가기가 눌리지 않는다
    private void hideBars() {
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        c.hide(WindowInsetsCompat.Type.systemBars());
    }

    // 소리가 휴대폰 스피커로 나는지 게임에 알려 준다 (js/main.js). 이어폰을 꽂거나 빼면 change로 다시 알린다
    @CapacitorPlugin(name = "AudioOutput")
    public static class AudioOutput extends Plugin {

        private AudioManager audio;
        private final AudioDeviceCallback watcher = new AudioDeviceCallback() {
            @Override
            public void onAudioDevicesAdded(AudioDeviceInfo[] added) {
                notifyListeners("change", state());
            }

            @Override
            public void onAudioDevicesRemoved(AudioDeviceInfo[] removed) {
                notifyListeners("change", state());
            }
        };

        @Override
        public void load() {
            audio = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
            audio.registerAudioDeviceCallback(watcher, new Handler(Looper.getMainLooper()));
        }

        @Override
        protected void handleOnDestroy() {
            audio.unregisterAudioDeviceCallback(watcher);
        }

        @PluginMethod
        public void get(PluginCall call) {
            call.resolve(state());
        }

        private JSObject state() {
            boolean speaker = false;
            boolean external = false;
            for (AudioDeviceInfo device : audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) {
                if (device.getType() == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER) speaker = true;
                else if (isExternal(device.getType())) external = true;
            }
            return new JSObject().put("speaker", speaker && !external);
        }

        // 통화용 블루투스(SCO)는 시계만 연결해도 잡힐 수 있어 넣지 않는다
        private static boolean isExternal(int type) {
            switch (type) {
                case AudioDeviceInfo.TYPE_WIRED_HEADSET:
                case AudioDeviceInfo.TYPE_WIRED_HEADPHONES:
                case AudioDeviceInfo.TYPE_BLUETOOTH_A2DP:
                case AudioDeviceInfo.TYPE_BLE_HEADSET:
                case AudioDeviceInfo.TYPE_BLE_SPEAKER:
                case AudioDeviceInfo.TYPE_BLE_BROADCAST:
                case AudioDeviceInfo.TYPE_HEARING_AID:
                case AudioDeviceInfo.TYPE_USB_HEADSET:
                case AudioDeviceInfo.TYPE_USB_DEVICE:
                case AudioDeviceInfo.TYPE_USB_ACCESSORY:
                case AudioDeviceInfo.TYPE_HDMI:
                case AudioDeviceInfo.TYPE_LINE_ANALOG:
                case AudioDeviceInfo.TYPE_AUX_LINE:
                case AudioDeviceInfo.TYPE_DOCK:
                    return true;
                default:
                    return false;
            }
        }
    }
}
