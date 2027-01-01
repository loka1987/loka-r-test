/* Loka — Pi Sign-In (OAuth implicit flow), test app.
   Guide: https://github.com/pi-apps/pi-platform-docs/blob/master/pi-sign-in.md

   Inside Pi Browser the app keeps its own Pi.authenticate login (payments need it).
   In an ordinary browser the sign-in button leaves for accounts.pinet.com, and
   signin.html reads the token back from the fragment, checks state, and stores the
   same session shape every page already reads, so nothing else changes. */
(function () {
  "use strict";

  var CLIENT_ID = "HPi-dV4wd-dY0WQfalQC4sJC5bdw2LGX8vJI34Q5YVE";
  var REDIRECT_PATH = "/signin.html";
  var STATE_KEY = "loka_pi_oauth_state";
  var SESSION_KEY = "loka_pi_session";

  function redirectUri() { return location.origin + REDIRECT_PATH; }
  function inPiBrowser() { return /PiBrowser/i.test(navigator.userAgent || ""); }

  function newState() {
    try {
      if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    } catch (e) {}
    return String(Date.now()) + Math.random().toString(16).slice(2);
  }

  /* The SDK path builds the URL; the plain URL is the fallback when the SDK is
     absent or its call does not leave the page. */
  function start() {
    var state = newState();
    try { sessionStorage.setItem(STATE_KEY, state); } catch (e) {}
    var left = false;
    function plain() {
      if (left) return;
      left = true;
      var url = new URL("https://accounts.pinet.com/oauth/authorize");
      url.searchParams.set("response_type", "token");
      url.searchParams.set("client_id", CLIENT_ID);
      url.searchParams.set("redirect_uri", redirectUri());
      url.searchParams.set("scope", "username");
      url.searchParams.set("state", state);
      location.assign(url.toString());
    }
    if (window.Pi && typeof window.Pi.signIn === "function") {
      try {
        var pending = window.Pi.signIn({ clientId: CLIENT_ID, redirectUri: redirectUri(), scopes: ["username"], state: state });
        if (pending && typeof pending.catch === "function") pending.catch(function (e) { console.error("Pi.signIn:", e); plain(); });
        setTimeout(plain, 1500);
        return;
      } catch (e) {
        console.error("Pi.signIn:", e);
      }
    }
    plain();
  }

  function saveSession(token, me) {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify({
        token: token,
        username: (me && me.username) || "",
        uid: (me && me.uid) || "",
        at: Date.now()
      }));
    } catch (e) {}
  }

  /* Called by signin.html. Returns {status: ok|error|badState|none, error?, user?}. */
  async function handleCallback() {
    var params = new URLSearchParams((location.hash || "").slice(1));
    if (!params.toString()) return { status: "none" };
    var expected = "";
    try { expected = sessionStorage.getItem(STATE_KEY) || ""; sessionStorage.removeItem(STATE_KEY); } catch (e) {}
    var state = params.get("state") || "";
    var error = params.get("error") || "";
    var token = params.get("access_token") || "";
    try { history.replaceState(null, "", location.pathname); } catch (e) {}
    if (!expected || state !== expected) return { status: "badState" };
    if (error) return { status: "error", error: error };
    if (!token) return { status: "error", error: "no_token" };
    try {
      var res = await fetch("https://api.minepi.com/v2/me", { headers: { Authorization: "Bearer " + token } });
      if (!res.ok) return { status: "error", error: "me_" + res.status };
      var me = await res.json().catch(function () { return null; });
      if (!me || !me.uid) return { status: "error", error: "no_uid" };
      saveSession(token, me);
      return { status: "ok", user: { uid: me.uid, username: me.username || "" } };
    } catch (e) {
      return { status: "error", error: "network" };
    }
  }

  /* One capture listener covers every sign-in button on every page that loads this
     file, and stays out of the way inside Pi Browser. */
  document.addEventListener("click", function (ev) {
    var el = ev.target && ev.target.closest ? ev.target.closest("#loginButton, #signInBtn, #promptSignInButton, [data-pi-signin]") : null;
    if (!el || inPiBrowser()) return;
    ev.preventDefault();
    ev.stopPropagation();
    start();
  }, true);

  window.LokaSignIn = {
    clientId: CLIENT_ID,
    redirectUri: redirectUri,
    inPiBrowser: inPiBrowser,
    start: start,
    handleCallback: handleCallback
  };
})();
