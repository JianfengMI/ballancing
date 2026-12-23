package io.github.jianfengmi.beamroller;

import android.content.Intent;
import android.util.Log;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.games.LeaderboardsClient;
import com.google.android.gms.games.PlayGames;
import com.google.android.gms.tasks.Task;

/** Google Play Games leaderboards for the web game (window.Capacitor.Plugins.PlayGames). */
@CapacitorPlugin(name = "PlayGames")
public class PlayGamesPlugin extends Plugin {
    private static final int RC_LEADERBOARD = 9004;

    private boolean ready(PluginCall call) {
        if (BeamRollerApp.playGamesReady) return true;
        call.reject("Play Games is not set up (game_services_project_id is missing)", "UNAVAILABLE");
        return false;
    }

    /** Resolves { available, authenticated }. Play Games signs players in automatically at launch. */
    @PluginMethod
    public void isAuthenticated(PluginCall call) {
        if (!BeamRollerApp.playGamesReady) {
            JSObject r = new JSObject();
            r.put("available", false);
            r.put("authenticated", false);
            call.resolve(r);
            return;
        }
        PlayGames.getGamesSignInClient(getActivity()).isAuthenticated().addOnCompleteListener(task -> {
            JSObject r = new JSObject();
            r.put("available", true);
            r.put("authenticated", task.isSuccessful() && task.getResult().isAuthenticated());
            call.resolve(r);
        });
    }

    /** Shows the Play Games sign-in prompt; resolves { authenticated }. */
    @PluginMethod
    public void signIn(PluginCall call) {
        if (!ready(call)) return;
        PlayGames.getGamesSignInClient(getActivity()).signIn().addOnCompleteListener(task -> {
            JSObject r = new JSObject();
            r.put("authenticated", task.isSuccessful() && task.getResult().isAuthenticated());
            call.resolve(r);
        });
    }

    /** { leaderboardId, score }: score is milliseconds for time boards, points for score boards. */
    @PluginMethod
    public void submitScore(PluginCall call) {
        if (!ready(call)) return;
        String id = call.getString("leaderboardId");
        Double score = call.getDouble("score");
        if (id == null || id.isEmpty() || score == null) {
            call.reject("leaderboardId and score are required");
            return;
        }
        PlayGames.getLeaderboardsClient(getActivity())
            .submitScoreImmediate(id, Math.round(score))
            .addOnSuccessListener(result -> call.resolve())
            .addOnFailureListener(e -> {
                Log.w("BeamRoller", "Score not submitted to " + id, e);
                call.reject(e.getMessage());
            });
    }

    /** { leaderboardId? }: opens one leaderboard, or the list of all of them. */
    @PluginMethod
    public void showLeaderboard(PluginCall call) {
        if (!ready(call)) return;
        String id = call.getString("leaderboardId");
        LeaderboardsClient client = PlayGames.getLeaderboardsClient(getActivity());
        Task<Intent> intent = (id == null || id.isEmpty())
            ? client.getAllLeaderboardsIntent()
            : client.getLeaderboardIntent(id);
        intent
            .addOnSuccessListener(i -> {
                getActivity().startActivityForResult(i, RC_LEADERBOARD);
                call.resolve();
            })
            .addOnFailureListener(e -> call.reject(e.getMessage()));
    }
}
