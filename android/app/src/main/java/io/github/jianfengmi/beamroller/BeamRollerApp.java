package io.github.jianfengmi.beamroller;

import android.app.Application;
import android.util.Log;

import com.google.android.gms.games.PlayGamesSdk;

public class BeamRollerApp extends Application {
    /** True once the Play Games SDK is initialised (needs a real project ID in strings.xml). */
    static boolean playGamesReady = false;

    @Override
    public void onCreate() {
        super.onCreate();
        // Until the Play Console project ID is filled in, skip Play Games so the app still runs.
        String id = getString(R.string.game_services_project_id);
        if (id.matches("\\d+")) {
            try {
                PlayGamesSdk.initialize(this);
                playGamesReady = true;
            } catch (RuntimeException e) {
                Log.w("BeamRoller", "Play Games init failed", e);
            }
        }
    }
}
