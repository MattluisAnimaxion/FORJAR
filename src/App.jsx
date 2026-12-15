import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { connectWallet, disconnectWallet } from "./wallet";
import "./App.css";

function App() {
  const [currentPage, setCurrentPage] = useState("home");
  const [showWalletPrompt, setShowWalletPrompt] = useState(false);
  const [walletMessage, setWalletMessage] = useState("");
  const [connectedWallet, setConnectedWallet] = useState(null);
  const [walletLoading, setWalletLoading] = useState(false);

  const handleWalletConnect = async () => {
    setWalletLoading(true);
    setWalletMessage("");

    try {
      const wallet = await connectWallet();
      setConnectedWallet(wallet);
      setWalletMessage("Devnet wallet connected successfully.");
    } catch (error) {
      setWalletMessage(
        error?.message || "Could not connect to the Devnet wallet."
      );
    } finally {
      setWalletLoading(false);
    }
  };

  const handleWalletDisconnect = async () => {
    setWalletLoading(true);
    setWalletMessage("");

    try {
      await disconnectWallet();
      setConnectedWallet(null);
      setWalletMessage("Wallet disconnected.");
    } catch (error) {
      setWalletMessage(error?.message || "Could not disconnect the wallet.");
    } finally {
      setWalletLoading(false);
    }
  };

  // DEVELOPER ACCOUNT
  const [accountMode, setAccountMode] = useState("signup");
  const [developerAccount, setDeveloperAccount] = useState(null);
  const [accountName, setAccountName] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const [accountPassword, setAccountPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accountMessage, setAccountMessage] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const [authUser, setAuthUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  // DEVELOPER APPLICATION
  const [submitted, setSubmitted] = useState(false);
  const [developerName, setDeveloperName] = useState("");
  const [projectName, setProjectName] = useState("");
  const [category, setCategory] = useState("");
  const [projectIdea, setProjectIdea] = useState("");
  const [applications, setApplications] = useState([]);

  // TOKEN DETAILS
  const [tokenName, setTokenName] = useState("");
  const [tokenSymbol, setTokenSymbol] = useState("");
  const [tokenDescription, setTokenDescription] = useState("");

  // TOKEN CREATION SETTINGS
  const [tokenSupply, setTokenSupply] = useState("1000000000");
  const [tokenDecimals, setTokenDecimals] = useState("9");
  const [communityAllocation, setCommunityAllocation] = useState("80");
  const [liquidityAllocation, setLiquidityAllocation] = useState("20");

  const inputStyle = {
    width: "100%",
    padding: "15px",
    marginTop: "9px",
    background: "#160020",
    color: "white",
    border: "1px solid #70418A",
    borderRadius: "8px",
    fontSize: "16px",
    outline: "none",
  };

  const labelStyle = {
    display: "block",
    marginTop: "22px",
    color: "#E7C9F5",
    fontWeight: "bold",
    letterSpacing: "1px",
  };

  const backButtonStyle = {
    padding: "13px 24px",
    background: "transparent",
    color: "white",
    border: "1px solid #A85BD0",
    borderRadius: "7px",
    cursor: "pointer",
    fontWeight: "bold",
    letterSpacing: "1px",
  };

  const primaryButtonStyle = {
    width: "100%",
    marginTop: "28px",
    padding: "17px",
    border: "none",
    borderRadius: "8px",
    background: "linear-gradient(90deg, #7900B0, #B34DE0)",
    color: "white",
    fontWeight: "900",
    fontSize: "16px",
    letterSpacing: "2px",
    cursor: "pointer",
  };

  const pageStyle = {
    minHeight: "100vh",
    padding: "40px 20px 80px",
    color: "white",
    background:
      "linear-gradient(140deg, #100018, #310044, #65008c, #170020)",
  };

  const panelStyle = {
    background: "rgba(12, 0, 20, 0.88)",
    border: "1px solid #70418A",
    borderRadius: "16px",
    padding: "30px",
    marginBottom: "25px",
  };

  const headingStyle = {
    textAlign: "center",
    margin: "45px 0 35px",
  };

  const logoStyle = {
    width: "min(75%, 280px)",
    objectFit: "contain",
    marginBottom: "20px",
  };

  const fromDatabase = (row) => ({
    id: row.id,
    developerId: row.developer_id,
    developerName: row.developer_name || "Developer",
    developerEmail: row.developer_email || "",
    projectName: row.concept_name,
    category: row.category || "Other",
    projectIdea: row.concept_description,
    status: row.status,
    submittedAt: row.created_at
      ? new Date(row.created_at).toLocaleString()
      : "",
    tokenDetails: row.token_details || null,
    tokenCreation: row.token_creation || null,
    paymentStatus: row.payment_status || "Not started",
    paymentSubmittedAt: row.payment_submitted_at
      ? new Date(row.payment_submitted_at).toLocaleString()
      : null,
    paymentConfirmedAt: row.payment_confirmed_at
      ? new Date(row.payment_confirmed_at).toLocaleString()
      : null,
  });

  const getDeveloperApplication = () =>
    applications.find(
      (application) => application.developerId === authUser?.id
    );

  const loadDeveloperData = async (user) => {
    if (!user) {
      setApplications([]);
      setDeveloperAccount(null);
      setEmailVerified(false);
      setIsAdmin(false);
      return;
    }

    const admin = user.app_metadata?.role === "admin";
    setIsAdmin(admin);

    setDeveloperAccount({
      id: user.id,
      name:
        user.user_metadata?.display_name ||
        user.user_metadata?.name ||
        user.email,
      email: user.email,
    });

    setEmailVerified(Boolean(user.email_confirmed_at));

    // Create the developer profile on the first authenticated session.
    const { data: profile, error: profileReadError } = await supabase
      .from("developer_profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();

    if (profileReadError) {
      console.error("Profile lookup:", profileReadError.message);
    }

    if (!profile) {
      const { error: profileInsertError } = await supabase
        .from("developer_profiles")
        .insert({
          id: user.id,
          display_name:
            user.user_metadata?.display_name || user.email,
        });

      if (profileInsertError) {
        console.error("Profile creation:", profileInsertError.message);
      }
    }

    const { data, error } = await supabase
      .from("developer_applications")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Application loading:", error.message);
      setAccountMessage(
        `Could not load applications: ${error.message}`
      );
      setApplications([]);
      return;
    }

    setApplications((data || []).map(fromDatabase));
  };

  useEffect(() => {
    let active = true;

    const start = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (error) {
        console.error("Supabase session:", error.message);
      }

      if (active) {
        const user = data.session?.user || null;

        setAuthUser(user);
        await loadDeveloperData(user);
        setAuthLoading(false);

        if (user?.app_metadata?.role === "admin") {
          setCurrentPage("admin");
        }
      }
    };

    start();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        const user = session?.user || null;
        setAuthUser(user);

        if (active) {
          Promise.resolve().then(async () => {
            await loadDeveloperData(user);

            if (user?.app_metadata?.role === "admin") {
              setCurrentPage("admin");
            }
          });
        }
      }
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const updateApplication = async (id, changes) => {
    const databaseChanges = {};

    if (Object.prototype.hasOwnProperty.call(changes, "status")) {
      databaseChanges.status = changes.status;
    }

    if (
      Object.prototype.hasOwnProperty.call(changes, "tokenDetails")
    ) {
      databaseChanges.token_details = changes.tokenDetails;
    }

    if (
      Object.prototype.hasOwnProperty.call(changes, "tokenCreation")
    ) {
      databaseChanges.token_creation = changes.tokenCreation;
    }

    if (
      Object.prototype.hasOwnProperty.call(changes, "paymentStatus")
    ) {
      databaseChanges.payment_status = changes.paymentStatus;
    }

    if (
      Object.prototype.hasOwnProperty.call(changes, "paymentSubmittedAt")
    ) {
      databaseChanges.payment_submitted_at =
        changes.paymentSubmittedAt
          ? new Date().toISOString()
          : null;
    }

    if (
      Object.prototype.hasOwnProperty.call(changes, "paymentConfirmedAt")
    ) {
      databaseChanges.payment_confirmed_at =
        changes.paymentConfirmedAt
          ? new Date().toISOString()
          : null;
    }

    const { data: updatedRow, error } = await supabase
      .from("developer_applications")
      .update(databaseChanges)
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      setAccountMessage(`Update failed: ${error.message}`);
      console.error("Application update:", error.message);
      return false;
    }

    if (!updatedRow) {
      setAccountMessage(
        "No application was updated. Check your access and try again."
      );
      return false;
    }

    setApplications((previous) =>
      previous.map((application) =>
        application.id === id
          ? { ...application, ...changes }
          : application
      )
    );

    return true;
  };

  const updateApplicationStatus = async (id, status) => {
    await updateApplication(id, { status });
  };

  const openAccountPage = () => {
    setAccountMode("signup");
    setAccountMessage("");
    setCurrentPage("account");
  };

  const handleSignup = async (event) => {
    event.preventDefault();
    setAccountMessage("");

    if (accountPassword !== confirmPassword) {
      setAccountMessage("Your passwords do not match.");
      return;
    }

    if (accountPassword.length < 8) {
      setAccountMessage(
        "Use a password with at least 8 characters."
      );
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      email: accountEmail.trim().toLowerCase(),
      password: accountPassword,
      options: {
        data: {
          display_name: accountName.trim(),
        },
      },
    });

    if (error) {
      setAccountMessage(error.message);
      return;
    }

    setDeveloperAccount({
      name: accountName.trim(),
      email: accountEmail.trim().toLowerCase(),
    });

    setAccountPassword("");
    setConfirmPassword("");

    setEmailVerified(Boolean(data.user?.email_confirmed_at));

    setAccountMessage(
      data.session
        ? "Your account is ready. Your email is confirmed."
        : "Confirmation email sent. Open the link in your email, then return here and log in."
    );

    setCurrentPage("verify");
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setAccountMessage("");

    const { data, error } = await supabase.auth.signInWithPassword({
      email: accountEmail.trim().toLowerCase(),
      password: accountPassword,
    });

    if (error) {
      setAccountMessage(error.message);
      return;
    }

    const user = data.user;

    setAuthUser(user);
    await loadDeveloperData(user);
    setAccountPassword("");

    if (!user.email_confirmed_at) {
      setCurrentPage("verify");
      setAccountMessage(
        "Please confirm your email before continuing."
      );
      return;
    }

    if (user.app_metadata?.role === "admin") {
      setCurrentPage("admin");
      return;
    }

    const { data: ownApplications, error: appError } = await supabase
      .from("developer_applications")
      .select("id")
      .eq("developer_id", user.id)
      .limit(1);

    if (appError) {
      setAccountMessage(appError.message);
      return;
    }

    setCurrentPage(
      ownApplications?.length ? "developerRoom" : "apply"
    );
  };

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setAccountMessage(error.message);
      return;
    }

    setAuthUser(null);
    setIsAdmin(false);
    setDeveloperAccount(null);
    setApplications([]);
    setCurrentPage("home");
  };

  if (
    ["apply", "developerRoom", "tokenSubmit", "tokenCreate", "payment"].includes(
      currentPage
    ) &&
    (!authUser || !emailVerified)
  ) {
    return (
      <main style={pageStyle}>
        <section
          style={{
            ...panelStyle,
            maxWidth: "650px",
            margin: "60px auto",
            textAlign: "center",
          }}
        >
          <h2 style={{ color: "#DDAAFF" }}>
            DEVELOPER SIGN-IN REQUIRED
          </h2>

          <p
            style={{
              color: "#C9ACD8",
              lineHeight: "1.7",
              marginTop: "12px",
            }}
          >
            Log in with a confirmed developer account to continue.
          </p>

          <button
            style={primaryButtonStyle}
            onClick={() => {
              setAccountMode("login");
              setCurrentPage("account");
            }}
          >
            GO TO LOGIN
          </button>
        </section>
      </main>
    );
  }

  if (authLoading) {
    return (
      <main
        className="homepage"
        style={{
          display: "grid",
          placeItems: "center",
          color: "white",
        }}
      >
        CONNECTING TO FORJAR...
      </main>
    );
  }

  // ABOUT FORJAR
  if (currentPage === "about") {
    return (
      <main className="about-page">
        <header className="about-header">
          <h1>ABOUT FORJAR</h1>
          <p>THE HOME OF ORIGINAL MEMES</p>
        </header>

        <section className="about-content">
          {[
            [
              "NOT ANOTHER COPY-PASTE GAME",
              "FORJAR is built around one simple idea: originality matters. Developers bring fresh concepts, create their own narratives and build communities around ideas that belong to them.",
            ],
            [
              "NO NEWS. NO TWITTER PLAYS.",
              "No launching a project just because a celebrity tweeted something. No turning every breaking news story or trending topic into a coin. FORJAR is about original ideas, not temporary internet hype.",
            ],
            [
              "ONE NARRATIVE. ONE TOKEN.",
              "One original concept gets its own place. We don't want multiple projects copying the same identity and fighting over the same idea.",
            ],
            [
              "ZERO FREE DEVELOPER TOKENS",
              "Developers receive no free or reserved token allocation simply for creating a project. The allocation model is designed around participants instead.",
            ],
            [
              "THE 3-MINUTE FAIR-LAUNCH WINDOW",
              "The early-buyer allocation window lasts three minutes. It is not supposed to be a race where the fastest transaction automatically gets a better price.",
            ],
            [
              "0.5% WALLET ALLOCATION CAP",
              "A single participant wallet cannot receive more than 0.5% of the total token supply through the early allocation.",
            ],
            [
              "ANTI-BUNDLING PROTECTION",
              "FORJAR is designed to review suspicious wallet concentration, shared funding patterns and coordinated activity. The goal is to identify situations where multiple wallets may be working together to bypass allocation limits.",
            ],
            [
              "ANTI-SNIPER MECHANISM",
              "FORJAR's proposed launch design uses an allocation window to make transaction speed less valuable.",
            ],
            [
              "GRADUAL TOKEN UNLOCKING",
              "The proposed model releases allocated tokens gradually over 30 minutes instead of making the entire allocation available at once.",
            ],
            [
              "ANTI-SYBIL PARTICIPATION RULE",
              "Splitting one person's participation across many wallets should not become a shortcut around the rules. FORJAR's proposed model includes measures intended to discourage excessive wallet splitting.",
            ],
            [
              "VERIFIED DEVELOPERS. PRIVATE USERS.",
              "Developers must verify their identity before submitting a project. Ordinary participants can keep their personal identities private.",
            ],
            [
              "ONLY 100 LAUNCHES A MONTH",
              "FORJAR is designed to limit launches to 100 per month. We want originality and quality to come before quantity.",
            ],
            [
              "DIRECT DEVELOPER COMMUNICATION",
              "Developers need a way to communicate with the platform. FORJAR includes direct communication between developers and the platform founder.",
            ],
            [
              "BUILT FOR ORIGINAL THINKERS",
              "Bring an idea. Build a community. Give it a launch. FORJAR is where original concepts get the opportunity to stand on their own.",
            ],
          ].map(([heading, description]) => (
            <article className="about-card" key={heading}>
              <div className="about-card-heading">
                <img src="/images/coin.png" alt="" />
                <h2>{heading}</h2>
              </div>
              <p>{description}</p>
            </article>
          ))}
        </section>

        <button
          className="back-home-button"
          onClick={() => setCurrentPage("home")}
        >
          ← BACK TO HOME
        </button>
      </main>
    );
  }

  // DEVELOPER ACCOUNT
  if (currentPage === "account") {
    return (
      <main style={pageStyle}>
        <div style={{ maxWidth: "650px", margin: "0 auto" }}>
          <button
            style={backButtonStyle}
            onClick={() => setCurrentPage("home")}
          >
            ← BACK HOME
          </button>

          <header style={headingStyle}>
            <img
              src="/images/forjar.png"
              alt="FORJAR"
              style={logoStyle}
            />

            <h1
              style={{
                fontSize: "clamp(30px, 6vw, 48px)",
                letterSpacing: "3px",
                fontWeight: "900",
              }}
            >
              DEVELOPER ACCESS
            </h1>

            <p style={{ color: "#DDB5F0", marginTop: "15px" }}>
              Your journey to launching on FORJAR starts here.
            </p>
          </header>

          <section style={panelStyle}>
            <div
              style={{
                display: "flex",
                gap: "10px",
                marginBottom: "30px",
              }}
            >
              <button
                style={{
                  ...backButtonStyle,
                  flex: 1,
                  background:
                    accountMode === "signup"
                      ? "#65008c"
                      : "transparent",
                }}
                onClick={() => {
                  setAccountMode("signup");
                  setAccountMessage("");
                }}
              >
                CREATE ACCOUNT
              </button>

              <button
                style={{
                  ...backButtonStyle,
                  flex: 1,
                  background:
                    accountMode === "login"
                      ? "#65008c"
                      : "transparent",
                }}
                onClick={() => {
                  setAccountMode("login");
                  setAccountMessage("");
                }}
              >
                LOGIN
              </button>
            </div>

            {accountMode === "signup" ? (
              <>
                <h2 style={{ fontSize: "24px" }}>
                  CREATE YOUR ACCOUNT
                </h2>

                <p
                  style={{
                    color: "#C9ACD8",
                    marginTop: "12px",
                    lineHeight: "1.7",
                  }}
                >
                  Create your developer profile before submitting an
                  original project.
                </p>

                <form onSubmit={handleSignup}>
                  <label style={labelStyle}>
                    DEVELOPER USERNAME
                    <input
                      style={inputStyle}
                      type="text"
                      placeholder="Choose a username"
                      value={accountName}
                      onChange={(event) =>
                        setAccountName(event.target.value)
                      }
                      required
                    />
                  </label>

                  <label style={labelStyle}>
                    EMAIL ADDRESS
                    <input
                      style={inputStyle}
                      type="email"
                      placeholder="you@example.com"
                      value={accountEmail}
                      onChange={(event) =>
                        setAccountEmail(event.target.value)
                      }
                      required
                    />
                  </label>

                  <label style={labelStyle}>
                    PASSWORD
                    <input
                      style={inputStyle}
                      type="password"
                      placeholder="Create a password"
                      value={accountPassword}
                      onChange={(event) =>
                        setAccountPassword(event.target.value)
                      }
                      minLength={6}
                      required
                    />
                  </label>

                  <label style={labelStyle}>
                    CONFIRM PASSWORD
                    <input
                      style={inputStyle}
                      type="password"
                      placeholder="Enter your password again"
                      value={confirmPassword}
                      onChange={(event) =>
                        setConfirmPassword(event.target.value)
                      }
                      minLength={6}
                      required
                    />
                  </label>

                  {accountMessage && (
                    <p
                      style={{
                        color: "#FF9AAB",
                        marginTop: "18px",
                      }}
                    >
                      {accountMessage}
                    </p>
                  )}

                  <button
                    type="submit"
                    style={primaryButtonStyle}
                  >
                    CREATE DEVELOPER ACCOUNT
                  </button>
                </form>
              </>
            ) : (
              <>
                <h2 style={{ fontSize: "24px" }}>
                  WELCOME BACK
                </h2>

                <p
                  style={{
                    color: "#C9ACD8",
                    marginTop: "12px",
                    lineHeight: "1.7",
                  }}
                >
                  Log in to continue your developer journey.
                </p>

                <form onSubmit={handleLogin}>
                  <label style={labelStyle}>
                    EMAIL ADDRESS
                    <input
                      style={inputStyle}
                      type="email"
                      placeholder="Your account email"
                      value={accountEmail}
                      onChange={(event) =>
                        setAccountEmail(event.target.value)
                      }
                      required
                    />
                  </label>

                  <label style={labelStyle}>
                    PASSWORD
                    <input
                      style={inputStyle}
                      type="password"
                      placeholder="Your password"
                      value={accountPassword}
                      onChange={(event) =>
                        setAccountPassword(event.target.value)
                      }
                      required
                    />
                  </label>

                  {accountMessage && (
                    <p
                      style={{
                        color: "#FF9AAB",
                        marginTop: "18px",
                      }}
                    >
                      {accountMessage}
                    </p>
                  )}

                  <button
                    type="submit"
                    style={primaryButtonStyle}
                  >
                    LOGIN TO FORJAR
                  </button>
                </form>
              </>
            )}
          </section>

          <p
            style={{
              textAlign: "center",
              color: "#A98BB7",
              fontSize: "12px",
              lineHeight: "1.7",
            }}
          >
            ACCOUNTS ARE SECURED THROUGH SUPABASE AUTHENTICATION.
          </p>
        </div>
      </main>
    );
  }

  // EMAIL VERIFICATION
  if (currentPage === "verify") {
    return (
      <main style={pageStyle}>
        <div style={{ maxWidth: "650px", margin: "0 auto" }}>
          <button
            style={backButtonStyle}
            onClick={() => setCurrentPage("account")}
          >
            ← BACK
          </button>

          <header style={headingStyle}>
            <img
              src="/images/forjar.png"
              alt="FORJAR"
              style={logoStyle}
            />

            <h1
              style={{
                fontSize: "clamp(28px, 6vw, 45px)",
                letterSpacing: "2px",
              }}
            >
              VERIFY YOUR EMAIL
            </h1>

            <p style={{ color: "#DDB5F0", marginTop: "15px" }}>
              One more step before your developer application.
            </p>
          </header>

          <section
            style={{
              ...panelStyle,
              textAlign: "center",
            }}
          >
            <div
              style={{
                fontSize: "55px",
                marginBottom: "20px",
              }}
            >
              ✉
            </div>

            <h2
              style={{
                color: "#DDAAFF",
                fontSize: "24px",
              }}
            >
              EMAIL CONFIRMATION
            </h2>

            <p
              style={{
                color: "#D1BEDD",
                lineHeight: "1.8",
                marginTop: "18px",
              }}
            >
              Your account email is:
            </p>

            <p
              style={{
                color: "white",
                fontWeight: "bold",
                marginTop: "8px",
                overflowWrap: "anywhere",
              }}
            >
              {developerAccount?.email || accountEmail}
            </p>

            <p
              style={{
                color: "#C9ACD8",
                lineHeight: "1.8",
                marginTop: "22px",
              }}
            >
              Supabase has sent a confirmation link to this address.
              Open that email and confirm your account. Then log in to
              FORJAR to continue. Verification cannot be simulated from
              this page.
            </p>

            {accountMessage && (
              <p
                style={{
                  color: "#DDAAFF",
                  marginTop: "16px",
                  lineHeight: "1.7",
                }}
              >
                {accountMessage}
              </p>
            )}

            <button
              style={primaryButtonStyle}
              onClick={() => {
                setAccountMode("login");
                setAccountMessage(
                  "After confirming your email, log in here."
                );
                setCurrentPage("account");
              }}
            >
              GO TO LOGIN
            </button>

            <p
              style={{
                color: "#A98BB7",
                fontSize: "12px",
                marginTop: "18px",
              }}
            >
              CHECK YOUR INBOX AND SPAM FOLDER.
            </p>
          </section>
        </div>
      </main>
    );
  }

  // DEVELOPER APPLICATION
  if (currentPage === "apply") {
    return (
      <main style={pageStyle}>
        <div style={{ maxWidth: "850px", margin: "0 auto" }}>
          <button
            style={backButtonStyle}
            onClick={() => setCurrentPage("home")}
          >
            ← BACK HOME
          </button>

          <header style={headingStyle}>
            <img
              src="/images/forjar.png"
              alt="FORJAR"
              style={logoStyle}
            />

            <h1
              style={{
                fontSize: "clamp(30px, 6vw, 52px)",
                letterSpacing: "3px",
                fontWeight: "900",
              }}
            >
              BECOME A LAUNCHER
            </h1>

            <p
              style={{
                color: "#DDB5F0",
                marginTop: "15px",
                lineHeight: "1.7",
              }}
            >
              Have an original idea? Bring it to FORJAR.
              <br />
              Start by telling us what you're building.
            </p>
          </header>

          <div style={panelStyle}>
            <h2
              style={{
                fontSize: "22px",
                marginBottom: "12px",
              }}
            >
              YOUR DEVELOPER APPLICATION
            </h2>

            <p
              style={{
                color: "#C9ACD8",
                lineHeight: "1.6",
              }}
            >
              Welcome, {developerAccount?.name}. Your email is
              confirmed. Now tell us about your project.
            </p>

            {submitted ? (
              <div
                style={{
                  marginTop: "25px",
                  padding: "25px",
                  background: "#260039",
                  border: "1px solid #A85BD0",
                  borderRadius: "12px",
                  textAlign: "center",
                }}
              >
                <h2
                  style={{
                    color: "#DDAAFF",
                    fontSize: "25px",
                  }}
                >
                  APPLICATION RECEIVED
                </h2>

                <p
                  style={{
                    marginTop: "15px",
                    lineHeight: "1.8",
                  }}
                >
                  Your application for <strong>{projectName}</strong>{" "}
                  has been saved securely. The next stage will be the
                  FORJAR Room.
                </p>

                <p
                  style={{
                    marginTop: "15px",
                    color: "#BDA3CB",
                    fontSize: "13px",
                  }}
                >
                  Your application is saved in the FORJAR database.
                </p>

                <button
                  style={{
                    ...backButtonStyle,
                    marginTop: "25px",
                    background: "#65008c",
                  }}
                  onClick={() => {
                    setSubmitted(false);
                    setCurrentPage("home");
                  }}
                >
                  RETURN HOME
                </button>
              </div>
            ) : (
              <form
                onSubmit={(event) => {
                  event.preventDefault();

                  const submitApplication = async () => {
                    const { data, error } = await supabase
                      .from("developer_applications")
                      .insert({
                        developer_id: authUser.id,
                        developer_name: developerName.trim(),
                        developer_email: authUser.email,
                        concept_name: projectName.trim(),
                        category,
                        concept_description: projectIdea.trim(),
                        status: "Pending review",
                      })
                      .select("*")
                      .single();

                    if (error) {
                      setAccountMessage(
                        `Application could not be submitted: ${error.message}`
                      );
                      return;
                    }

                    setApplications((previous) => [
                      fromDatabase(data),
                      ...previous,
                    ]);

                    setAccountMessage("");
                    setSubmitted(true);
                  };

                  submitApplication();
                }}
              >
                <label style={labelStyle}>
                  DEVELOPER DISPLAY NAME
                  <input
                    style={inputStyle}
                    type="text"
                    placeholder="What should we call you?"
                    value={developerName}
                    onChange={(event) =>
                      setDeveloperName(event.target.value)
                    }
                    required
                  />
                </label>

                <label style={labelStyle}>
                  PROJECT NAME
                  <input
                    style={inputStyle}
                    type="text"
                    placeholder="Your original project name"
                    value={projectName}
                    onChange={(event) =>
                      setProjectName(event.target.value)
                    }
                    required
                  />
                </label>

                <label style={labelStyle}>
                  PROJECT CATEGORY
                  <select
                    style={inputStyle}
                    value={category}
                    onChange={(event) =>
                      setCategory(event.target.value)
                    }
                    required
                  >
                    <option value="">Choose a category</option>
                    <option value="Meme">Meme</option>
                    <option value="Character">Character</option>
                    <option value="Culture">Culture</option>
                    <option value="Community">
                      Community concept
                    </option>
                    <option value="Other">
                      Other original concept
                    </option>
                  </select>
                </label>

                <label style={labelStyle}>
                  TELL US ABOUT YOUR IDEA
                  <textarea
                    style={{
                      ...inputStyle,
                      minHeight: "150px",
                      resize: "vertical",
                    }}
                    placeholder="What makes your idea original? What is the story behind it?"
                    value={projectIdea}
                    onChange={(event) =>
                      setProjectIdea(event.target.value)
                    }
                    required
                  />
                </label>

                <div
                  style={{
                    marginTop: "30px",
                    padding: "20px",
                    borderRadius: "10px",
                    background: "#21002F",
                    border: "1px solid #70418A",
                  }}
                >
                  <h3 style={{ color: "#DDAAFF" }}>
                    TEST ENVIRONMENT
                  </h3>

                  <p
                    style={{
                      marginTop: "10px",
                      color: "#D1BEDD",
                      lineHeight: "1.7",
                    }}
                  >
                    A simulated test balance and wallet demonstration
                    will be available in a later prototype stage. No
                    real funds are used here.
                  </p>

                  <div
                    style={{
                      marginTop: "15px",
                      padding: "15px",
                      background: "#100018",
                      borderRadius: "8px",
                    }}
                  >
                    <p
                      style={{
                        color: "#B99BCB",
                        fontSize: "13px",
                      }}
                    >
                      DEMO WALLET BALANCE
                    </p>

                    <h2
                      style={{
                        color: "#DDAAFF",
                        fontSize: "28px",
                        marginTop: "5px",
                      }}
                    >
                      0.00 TEST SOL
                    </h2>

                    <p
                      style={{
                        fontSize: "12px",
                        color: "#A78BB5",
                        marginTop: "5px",
                      }}
                    >
                      SIMULATED BALANCE — NO REAL VALUE
                    </p>
                  </div>
                </div>

                {accountMessage && (
                  <p
                    style={{
                      color: "#FF9AAB",
                      marginTop: "18px",
                    }}
                  >
                    {accountMessage}
                  </p>
                )}

                <button
                  type="submit"
                  style={primaryButtonStyle}
                >
                  SUBMIT APPLICATION
                </button>
              </form>
            )}
          </div>

          <p
            style={{
              textAlign: "center",
              color: "#A98BB7",
              fontSize: "13px",
              marginTop: "25px",
            }}
          >
            FORJAR • ORIGINAL IDEAS ONLY
          </p>
        </div>
      </main>
    );
  }

  // DEVELOPER LAUNCH ROOM
  if (currentPage === "developerRoom") {
    const application = getDeveloperApplication();

    return (
      <main style={pageStyle}>
        <div style={{ maxWidth: "850px", margin: "0 auto" }}>
          <button
            style={backButtonStyle}
            onClick={() => setCurrentPage("home")}
          >
            ← BACK HOME
          </button>

          <header style={headingStyle}>
            <img
              src="/images/forjar.png"
              alt="FORJAR"
              style={logoStyle}
            />

            <h1
              style={{
                fontSize: "clamp(30px, 6vw, 52px)",
                letterSpacing: "3px",
                fontWeight: "900",
              }}
            >
              DEVELOPER LAUNCH ROOM
            </h1>

            <p
              style={{
                color: "#DDB5F0",
                marginTop: "15px",
                lineHeight: "1.7",
              }}
            >
              Your project review and next steps.
            </p>
          </header>

          {!application ? (
            <section style={panelStyle}>
              <h2 style={{ color: "#DDAAFF" }}>
                NO APPLICATION FOUND
              </h2>

              <p
                style={{
                  color: "#C9ACD8",
                  marginTop: "12px",
                  lineHeight: "1.7",
                }}
              >
                Submit a developer concept before entering the Launch
                Room.
              </p>

              <button
                style={primaryButtonStyle}
                onClick={() => setCurrentPage("apply")}
              >
                START AN APPLICATION
              </button>
            </section>
          ) : (
            <section style={panelStyle}>
              <p
                style={{
                  color: "#BDA3CB",
                  fontSize: "12px",
                  letterSpacing: "1px",
                }}
              >
                YOUR SUBMITTED CONCEPT
              </p>

              <h2
                style={{
                  color: "#E7C9F5",
                  fontSize: "28px",
                  marginTop: "8px",
                }}
              >
                {application.projectName}
              </h2>

              <p
                style={{
                  color: "#C9ACD8",
                  marginTop: "8px",
                }}
              >
                Category: {application.category}
              </p>

              <div
                style={{
                  marginTop: "22px",
                  padding: "18px",
                  borderRadius: "10px",
                  background: "#160020",
                  border: "1px solid #70418A",
                }}
              >
                <p
                  style={{
                    color: "#BDA3CB",
                    fontSize: "12px",
                    letterSpacing: "1px",
                  }}
                >
                  APPLICATION STATUS
                </p>

                <h2
                  style={{
                    color: application.status.includes("Approved")
                      ? "#75E0AE"
                      : application.status.includes("Rejected")
                        ? "#FF9AAB"
                        : "#DDAAFF",
                    marginTop: "8px",
                  }}
                >
                  {application.status.toUpperCase()}
                </h2>

                <p
                  style={{
                    color: "#C9ACD8",
                    lineHeight: "1.7",
                    marginTop: "12px",
                  }}
                >
                  {application.status === "Pending review"
                    ? "Your concept is waiting for review."
                    : application.status === "Rejected"
                      ? "This concept was not approved."
                      : application.status === "Platform fee required"
                        ? "Your token details have been submitted. The platform fee stage is next."
                        : application.status === "Payment submitted"
                          ? "Your platform fee submission is waiting for admin confirmation."
                          : application.status === "Token details submitted"
                            ? "Your platform fee has been confirmed. Your token details are waiting for admin review."
                            : application.status === "Token approved"
                              ? "Your token details have been approved. You can now configure token creation settings."
                              : application.status === "Token rejected"
                                ? "Your submitted token details were not approved."
                                : application.status ===
                                    "Token creation submitted"
                                  ? "Your proposed token settings are waiting for admin review."
                                  : application.status ===
                                      "Token creation approved"
                                    ? "Your token creation settings have been approved. The next stage is launch preparation."
                                    : application.status ===
                                        "Token creation rejected"
                                      ? "Your token creation settings were not approved. Review the decision with FORJAR admin."
                                      : "Your concept has been approved. You can now submit token details."}
                </p>
              </div>

              {application.status === "Approved" && (
                <button
                  style={primaryButtonStyle}
                  onClick={() => setCurrentPage("tokenSubmit")}
                >
                  CONTINUE TO TOKEN DETAILS
                </button>
              )}

              {application.status === "Platform fee required" && (
                <button
                  style={primaryButtonStyle}
                  onClick={() => setCurrentPage("payment")}
                >
                  CONTINUE TO PLATFORM FEE PAYMENT
                </button>
              )}

              {application.status === "Payment submitted" && (
                <div
                  style={{
                    marginTop: "22px",
                    padding: "18px",
                    background: "#21002F",
                    border: "1px solid #A85BD0",
                    borderRadius: "10px",
                  }}
                >
                  <h3 style={{ color: "#DDAAFF" }}>
                    PAYMENT AWAITING CONFIRMATION
                  </h3>

                  <p
                    style={{
                      color: "#C9ACD8",
                      lineHeight: "1.7",
                      marginTop: "10px",
                    }}
                  >
                    Your simulated platform fee submission is waiting
                    for FORJAR admin to confirm it.
                  </p>
                </div>
              )}

              {application.paymentStatus === "Confirmed" && (
                <div
                  style={{
                    marginTop: "22px",
                    padding: "18px",
                    background: "#10291F",
                    border: "1px solid #43C98B",
                    borderRadius: "10px",
                  }}
                >
                  <h3 style={{ color: "#75E0AE" }}>
                    PLATFORM FEE CONFIRMED
                  </h3>

                  <p
                    style={{
                      color: "#C9ACD8",
                      marginTop: "8px",
                      lineHeight: "1.7",
                    }}
                  >
                    Your platform fee has been confirmed in this demo.
                  </p>
                </div>
              )}

              {application.tokenDetails && (
                <div
                  style={{
                    marginTop: "22px",
                    padding: "20px",
                    borderRadius: "10px",
                    background: "#160020",
                    border: "1px solid #70418A",
                  }}
                >
                  <h3 style={{ color: "#DDAAFF" }}>
                    YOUR SUBMITTED TOKEN DETAILS
                  </h3>

                  <p
                    style={{
                      color: "#E7C9F5",
                      marginTop: "15px",
                      fontSize: "20px",
                      fontWeight: "bold",
                    }}
                  >
                    {application.tokenDetails.name} (
                    {application.tokenDetails.symbol})
                  </p>

                  <p
                    style={{
                      color: "#C9ACD8",
                      lineHeight: "1.7",
                      marginTop: "10px",
                    }}
                  >
                    {application.tokenDetails.description}
                  </p>

                  <p
                    style={{
                      color: "#A98BB7",
                      fontSize: "12px",
                      marginTop: "15px",
                    }}
                  >
                    SUBMITTED: {application.tokenDetails.submittedAt}
                  </p>

                  <p
                    style={{
                      color: "#A98BB7",
                      fontSize: "12px",
                      marginTop: "8px",
                    }}
                  >
                    LOCAL DEMO ONLY — NO TOKEN HAS BEEN CREATED.
                  </p>
                </div>
              )}

              {application.status === "Token approved" && (
                <div
                  style={{
                    marginTop: "22px",
                    padding: "20px",
                    borderRadius: "10px",
                    background: "#21002F",
                    border: "1px solid #A85BD0",
                  }}
                >
                  <h3 style={{ color: "#75E0AE" }}>
                    NEXT STAGE: TOKEN CREATION
                  </h3>

                  <p
                    style={{
                      color: "#C9ACD8",
                      lineHeight: "1.7",
                      marginTop: "10px",
                    }}
                  >
                    Your token identity has been accepted. You can now
                    set the proposed supply, decimals and allocation
                    settings. Liquidity will be handled later during
                    launch preparation.
                  </p>

                  <button
                    style={primaryButtonStyle}
                    onClick={() => setCurrentPage("tokenCreate")}
                  >
                    CONTINUE TO TOKEN CREATION
                  </button>
                </div>
              )}

              {application.tokenCreation && (
                <div
                  style={{
                    marginTop: "22px",
                    padding: "20px",
                    borderRadius: "10px",
                    background: "#160020",
                    border: "1px solid #70418A",
                  }}
                >
                  <h3 style={{ color: "#DDAAFF" }}>
                    TOKEN CREATION SETTINGS
                  </h3>

                  <p
                    style={{
                      color: "#C9ACD8",
                      marginTop: "12px",
                    }}
                  >
                    Total supply:{" "}
                    <strong>
                      {Number(
                        application.tokenCreation.supply
                      ).toLocaleString()}
                    </strong>
                  </p>

                  <p
                    style={{
                      color: "#C9ACD8",
                      marginTop: "8px",
                    }}
                  >
                    Decimals:{" "}
                    <strong>
                      {application.tokenCreation.decimals}
                    </strong>
                  </p>

                  <p
                    style={{
                      color: "#C9ACD8",
                      marginTop: "8px",
                    }}
                  >
                    Community allocation:{" "}
                    <strong>
                      {application.tokenCreation.community}%
                    </strong>
                  </p>

                  <p
                    style={{
                      color: "#C9ACD8",
                      marginTop: "8px",
                    }}
                  >
                    Liquidity allocation:{" "}
                    <strong>
                      {application.tokenCreation.liquidity}%
                    </strong>
                  </p>

                  <p
                    style={{
                      color: "#A98BB7",
                      fontSize: "12px",
                      marginTop: "12px",
                    }}
                  >
                    LOCAL DEMO SETTINGS — NOT ON-CHAIN.
                  </p>
                </div>
              )}

              {application.status === "Token creation submitted" && (
                <div
                  style={{
                    marginTop: "22px",
                    padding: "18px",
                    background: "#21002F",
                    border: "1px solid #A85BD0",
                    borderRadius: "10px",
                  }}
                >
                  <h3 style={{ color: "#DDAAFF" }}>
                    TOKEN SETTINGS UNDER REVIEW
                  </h3>

                  <p
                    style={{
                      color: "#C9ACD8",
                      marginTop: "10px",
                      lineHeight: "1.7",
                    }}
                  >
                    Your proposed token creation settings are with
                    FORJAR admin.
                  </p>
                </div>
              )}

              {application.status === "Token creation approved" && (
                <div
                  style={{
                    marginTop: "22px",
                    padding: "20px",
                    background: "#10291F",
                    border: "1px solid #43C98B",
                    borderRadius: "10px",
                  }}
                >
                  <h3 style={{ color: "#75E0AE" }}>
                    TOKEN SETTINGS APPROVED
                  </h3>

                  <p
                    style={{
                      color: "#C9ACD8",
                      lineHeight: "1.7",
                      marginTop: "10px",
                    }}
                  >
                    Your proposed token settings have passed this demo
                    review. The next stage will be launch preparation,
                    including the separate liquidity contribution.
                  </p>

                  <p
                    style={{
                      color: "#A98BB7",
                      fontSize: "12px",
                      marginTop: "12px",
                    }}
                  >
                    NO TOKEN HAS BEEN CREATED. NO LIQUIDITY HAS BEEN
                    DEPOSITED.
                  </p>
                </div>
              )}
            </section>
          )}
        </div>
      </main>
    );
  }

  // TOKEN DETAILS SUBMISSION
  if (currentPage === "tokenSubmit") {
    const application = getDeveloperApplication();

    if (!application || application.status !== "Approved") {
      return (
        <main style={pageStyle}>
          <section
            style={{
              ...panelStyle,
              maxWidth: "650px",
              margin: "60px auto",
              textAlign: "center",
            }}
          >
            <h2 style={{ color: "#DDAAFF" }}>
              ACCESS NOT AVAILABLE
            </h2>

            <p
              style={{
                color: "#C9ACD8",
                marginTop: "12px",
                lineHeight: "1.7",
              }}
            >
              Token details are available only after your concept has
              been approved.
            </p>

            <button
              style={primaryButtonStyle}
              onClick={() => setCurrentPage("developerRoom")}
            >
              RETURN TO LAUNCH ROOM
            </button>
          </section>
        </main>
      );
    }

    return (
      <main style={pageStyle}>
        <div style={{ maxWidth: "750px", margin: "0 auto" }}>
          <button
            style={backButtonStyle}
            onClick={() => setCurrentPage("developerRoom")}
          >
            ← BACK TO LAUNCH ROOM
          </button>

          <header style={headingStyle}>
            <img
              src="/images/forjar.png"
              alt="FORJAR"
              style={logoStyle}
            />

            <h1
              style={{
                fontSize: "clamp(30px, 6vw, 50px)",
                letterSpacing: "3px",
                fontWeight: "900",
              }}
            >
              TOKEN DETAILS
            </h1>

            <p
              style={{
                color: "#DDB5F0",
                marginTop: "15px",
                lineHeight: "1.7",
              }}
            >
              Your concept has been approved. Submit the proposed token
              identity for review.
            </p>
          </header>

          <section style={panelStyle}>
            <p
              style={{
                color: "#C9ACD8",
                lineHeight: "1.7",
              }}
            >
              Approved project: <strong>{application.projectName}</strong>
            </p>

            <form
              onSubmit={async (event) => {
                event.preventDefault();

                const details = {
                  name: tokenName.trim(),
                  symbol: tokenSymbol.trim().toUpperCase(),
                  description: tokenDescription.trim(),
                  developerEmail: developerAccount?.email,
                  submittedAt: new Date().toLocaleString(),
                };

                const saved = await updateApplication(
                  application.id,
                  {
                    tokenDetails: details,
                    status: "Platform fee required",
                    paymentStatus: "Not started",
                  }
                );

                if (!saved) return;

                setTokenName("");
                setTokenSymbol("");
                setTokenDescription("");
                setCurrentPage("developerRoom");
              }}
            >
              <label style={labelStyle}>
                TOKEN NAME
                <input
                  style={inputStyle}
                  type="text"
                  placeholder="Proposed token name"
                  value={tokenName}
                  onChange={(event) =>
                    setTokenName(event.target.value)
                  }
                  maxLength={40}
                  required
                />
              </label>

              <label style={labelStyle}>
                TOKEN SYMBOL
                <input
                  style={inputStyle}
                  type="text"
                  placeholder="e.g. FORJ"
                  value={tokenSymbol}
                  onChange={(event) =>
                    setTokenSymbol(
                      event.target.value
                        .replace(/[^a-zA-Z0-9]/g, "")
                        .slice(0, 10)
                    )
                  }
                  maxLength={10}
                  required
                />
              </label>

              <label style={labelStyle}>
                TOKEN DESCRIPTION
                <textarea
                  style={{
                    ...inputStyle,
                    minHeight: "140px",
                    resize: "vertical",
                  }}
                  placeholder="Describe the token identity and how it connects to your approved concept."
                  value={tokenDescription}
                  onChange={(event) =>
                    setTokenDescription(event.target.value)
                  }
                  maxLength={500}
                  required
                />
              </label>

              <div
                style={{
                  marginTop: "25px",
                  padding: "16px",
                  borderRadius: "10px",
                  background: "#21002F",
                  border: "1px solid #70418A",
                }}
              >
                <p
                  style={{
                    color: "#DDAAFF",
                    fontWeight: "bold",
                  }}
                >
                  NEXT STEP: PLATFORM FEE
                </p>

                <p
                  style={{
                    color: "#C9ACD8",
                    lineHeight: "1.7",
                    marginTop: "8px",
                    fontSize: "14px",
                  }}
                >
                  After submitting your token details, the platform fee
                  stage will appear. Token details will only enter admin
                  review after the platform fee has been confirmed.
                  Liquidity is a separate later stage.
                </p>
              </div>

              <button
                type="submit"
                style={primaryButtonStyle}
              >
                SUBMIT TOKEN DETAILS
              </button>
            </form>
          </section>
        </div>
      </main>
    );
  }

  // TOKEN CREATION SETTINGS
  if (currentPage === "tokenCreate") {
    const application = getDeveloperApplication();

    if (!application || application.status !== "Token approved") {
      return (
        <main style={pageStyle}>
          <section
            style={{
              ...panelStyle,
              maxWidth: "650px",
              margin: "60px auto",
              textAlign: "center",
            }}
          >
            <h2 style={{ color: "#DDAAFF" }}>
              ACCESS NOT AVAILABLE
            </h2>

            <p
              style={{
                color: "#C9ACD8",
                marginTop: "12px",
                lineHeight: "1.7",
              }}
            >
              Token creation settings are available only after your
              token details have been approved.
            </p>

            <button
              style={primaryButtonStyle}
              onClick={() => setCurrentPage("developerRoom")}
            >
              RETURN TO LAUNCH ROOM
            </button>
          </section>
        </main>
      );
    }

    const totalAllocation =
      Number(communityAllocation) + Number(liquidityAllocation);

    return (
      <main style={pageStyle}>
        <div style={{ maxWidth: "750px", margin: "0 auto" }}>
          <button
            style={backButtonStyle}
            onClick={() => setCurrentPage("developerRoom")}
          >
            ← BACK TO LAUNCH ROOM
          </button>

          <header style={headingStyle}>
            <img
              src="/images/forjar.png"
              alt="FORJAR"
              style={logoStyle}
            />

            <h1
              style={{
                fontSize: "clamp(30px, 6vw, 50px)",
                letterSpacing: "3px",
                fontWeight: "900",
              }}
            >
              TOKEN CREATION
            </h1>

            <p
              style={{
                color: "#DDB5F0",
                marginTop: "15px",
                lineHeight: "1.7",
              }}
            >
              Configure the proposed token structure for admin review.
            </p>
          </header>

          <section style={panelStyle}>
            <p
              style={{
                color: "#BDA3CB",
                fontSize: "12px",
                letterSpacing: "1px",
              }}
            >
              APPROVED TOKEN
            </p>

            <h2
              style={{
                color: "#E7C9F5",
                fontSize: "27px",
                marginTop: "8px",
              }}
            >
              {application.tokenDetails.name} (
              {application.tokenDetails.symbol})
            </h2>

            <p
              style={{
                color: "#C9ACD8",
                lineHeight: "1.7",
                marginTop: "10px",
              }}
            >
              {application.tokenDetails.description}
            </p>

            <form
              onSubmit={async (event) => {
                event.preventDefault();

                const settings = {
                  supply: tokenSupply,
                  decimals: tokenDecimals,
                  community: communityAllocation,
                  liquidity: liquidityAllocation,
                  submittedAt: new Date().toLocaleString(),
                };

                const saved = await updateApplication(
                  application.id,
                  {
                    tokenCreation: settings,
                    status: "Token creation submitted",
                  }
                );

                if (saved) {
                  setCurrentPage("developerRoom");
                }
              }}
            >
              <label style={labelStyle}>
                TOTAL TOKEN SUPPLY
                <input
                  style={inputStyle}
                  type="number"
                  min="1"
                  step="1"
                  value={tokenSupply}
                  onChange={(event) =>
                    setTokenSupply(event.target.value)
                  }
                  required
                />
              </label>

              <p
                style={{
                  color: "#A98BB7",
                  fontSize: "13px",
                  marginTop: "8px",
                }}
              >
                The total number of tokens proposed for this project.
              </p>

              <label style={labelStyle}>
                DECIMAL PLACES
                <select
                  style={inputStyle}
                  value={tokenDecimals}
                  onChange={(event) =>
                    setTokenDecimals(event.target.value)
                  }
                >
                  <option value="0">0 decimals</option>
                  <option value="2">2 decimals</option>
                  <option value="6">6 decimals</option>
                  <option value="9">9 decimals</option>
                </select>
              </label>

              <p
                style={{
                  color: "#A98BB7",
                  fontSize: "13px",
                  marginTop: "8px",
                }}
              >
                Decimals determine how finely a token can be divided.
              </p>

              <label style={labelStyle}>
                COMMUNITY ALLOCATION (%)
                <input
                  style={inputStyle}
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  value={communityAllocation}
                  onChange={(event) =>
                    setCommunityAllocation(event.target.value)
                  }
                  required
                />
              </label>

              <label style={labelStyle}>
                LIQUIDITY ALLOCATION (%)
                <input
                  style={inputStyle}
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  value={liquidityAllocation}
                  onChange={(event) =>
                    setLiquidityAllocation(event.target.value)
                  }
                  required
                />
              </label>

              <div
                style={{
                  marginTop: "25px",
                  padding: "20px",
                  borderRadius: "10px",
                  background: "#21002F",
                  border: "1px solid #70418A",
                }}
              >
                <h3 style={{ color: "#DDAAFF" }}>
                  ALLOCATION SUMMARY
                </h3>

                <p
                  style={{
                    color: "#E7C9F5",
                    marginTop: "12px",
                  }}
                >
                  Community: {communityAllocation || 0}%
                </p>

                <p
                  style={{
                    color: "#E7C9F5",
                    marginTop: "8px",
                  }}
                >
                  Liquidity: {liquidityAllocation || 0}%
                </p>

                <div
                  style={{
                    height: "10px",
                    background: "#160020",
                    borderRadius: "10px",
                    overflow: "hidden",
                    marginTop: "15px",
                  }}
                >
                  <div
                    style={{
                      width: `${Math.min(totalAllocation, 100)}%`,
                      height: "100%",
                      background:
                        "linear-gradient(90deg, #7900B0, #B34DE0)",
                    }}
                  />
                </div>

                <h2
                  style={{
                    color:
                      totalAllocation === 100
                        ? "#75E0AE"
                        : "#FFB4C2",
                    marginTop: "15px",
                  }}
                >
                  TOTAL: {totalAllocation}%
                </h2>

                {totalAllocation !== 100 && (
                  <p
                    style={{
                      color: "#FFB4C2",
                      fontSize: "13px",
                      marginTop: "8px",
                    }}
                  >
                    Your allocations must add up to exactly 100%.
                  </p>
                )}
              </div>

              <div
                style={{
                  marginTop: "22px",
                  padding: "18px",
                  borderRadius: "10px",
                  background: "#160020",
                  border: "1px solid #70418A",
                }}
              >
                <h3 style={{ color: "#DDAAFF" }}>
                  IMPORTANT: LIQUIDITY CONTRIBUTION COMES LATER
                </h3>

                <p
                  style={{
                    color: "#C9ACD8",
                    lineHeight: "1.7",
                    marginTop: "10px",
                  }}
                >
                  These are proposed token allocation settings only.
                  The separate liquidity contribution will be handled
                  during launch preparation, after these settings are
                  approved. This screen does not request or transfer
                  funds.
                </p>
              </div>

              <button
                type="submit"
                disabled={
                  totalAllocation !== 100 ||
                  Number(tokenSupply) <= 0
                }
                style={{
                  ...primaryButtonStyle,
                  opacity:
                    totalAllocation !== 100 ||
                    Number(tokenSupply) <= 0
                      ? 0.5
                      : 1,
                  cursor:
                    totalAllocation !== 100 ||
                    Number(tokenSupply) <= 0
                      ? "not-allowed"
                      : "pointer",
                }}
              >
                SUBMIT TOKEN CREATION SETTINGS
              </button>
            </form>

            <p
              style={{
                color: "#A98BB7",
                fontSize: "12px",
                lineHeight: "1.7",
                marginTop: "20px",
                textAlign: "center",
              }}
            >
              LOCAL PROTOTYPE ONLY — THIS DOES NOT CREATE A BLOCKCHAIN
              TOKEN.
            </p>
          </section>
        </div>
      </main>
    );
  }

  // PLATFORM FEE PAYMENT SCREEN
  if (currentPage === "payment") {
    const application = getDeveloperApplication();

    if (
      !application ||
      application.status !== "Platform fee required"
    ) {
      return (
        <main style={pageStyle}>
          <section
            style={{
              ...panelStyle,
              maxWidth: "650px",
              margin: "60px auto",
              textAlign: "center",
            }}
          >
            <h2 style={{ color: "#DDAAFF" }}>
              PAYMENT STAGE UNAVAILABLE
            </h2>

            <p
              style={{
                color: "#C9ACD8",
                marginTop: "12px",
                lineHeight: "1.7",
              }}
            >
              This stage becomes available after your concept is
              approved and your token details have been submitted.
            </p>

            <button
              style={primaryButtonStyle}
              onClick={() => setCurrentPage("developerRoom")}
            >
              RETURN TO LAUNCH ROOM
            </button>
          </section>
        </main>
      );
    }

    return (
      <main style={pageStyle}>
        <div style={{ maxWidth: "750px", margin: "0 auto" }}>
          <button
            style={backButtonStyle}
            onClick={() => setCurrentPage("developerRoom")}
          >
            ← BACK TO LAUNCH ROOM
          </button>

          <header style={headingStyle}>
            <img
              src="/images/forjar.png"
              alt="FORJAR"
              style={logoStyle}
            />

            <h1
              style={{
                fontSize: "clamp(30px, 6vw, 50px)",
                letterSpacing: "3px",
                fontWeight: "900",
              }}
            >
              PLATFORM FEE
            </h1>

            <p
              style={{
                color: "#DDB5F0",
                marginTop: "15px",
                lineHeight: "1.7",
              }}
            >
              One step remains before your token details enter review.
            </p>
          </header>

          <section style={panelStyle}>
            <p
              style={{
                color: "#BDA3CB",
                fontSize: "12px",
                letterSpacing: "1px",
              }}
            >
              PROJECT
            </p>

            <h2
              style={{
                color: "#E7C9F5",
                fontSize: "25px",
                marginTop: "8px",
              }}
            >
              {application.projectName}
            </h2>

            <div
              style={{
                marginTop: "25px",
                padding: "24px",
                borderRadius: "12px",
                background: "#21002F",
                border: "1px solid #A85BD0",
              }}
            >
              <p
                style={{
                  color: "#DDAAFF",
                  fontSize: "13px",
                  fontWeight: "bold",
                  letterSpacing: "2px",
                }}
              >
                FORJAR PLATFORM FEE
              </p>

              <h2
                style={{
                  color: "white",
                  fontSize: "clamp(35px, 8vw, 52px)",
                  marginTop: "15px",
                }}
              >
                $1,000
              </h2>

              <p
                style={{
                  color: "#C9ACD8",
                  marginTop: "8px",
                }}
              >
                SOL equivalent
              </p>

              <div
                style={{
                  height: "1px",
                  background: "#70418A",
                  margin: "22px 0",
                }}
              />

              <p
                style={{
                  color: "#DDAAFF",
                  fontWeight: "bold",
                }}
              >
                PAYMENT PURPOSE
              </p>

              <p
                style={{
                  color: "#E7C9F5",
                  marginTop: "8px",
                  lineHeight: "1.7",
                }}
              >
                Platform fee — designated for the FORJAR founder
                wallet.
              </p>
            </div>

            <div
              style={{
                marginTop: "20px",
                padding: "20px",
                borderRadius: "10px",
                background: "#160020",
                border: "1px solid #70418A",
              }}
            >
              <h3 style={{ color: "#DDAAFF" }}>
                LIQUIDITY IS A SEPARATE STAGE
              </h3>

              <p
                style={{
                  color: "#C9ACD8",
                  lineHeight: "1.8",
                  marginTop: "10px",
                }}
              >
                The platform fee shown here is separate from the
                proposed liquidity contribution. Liquidity is handled
                later, after token details are accepted, during token
                creation and launch preparation.
              </p>
            </div>

            <div
              style={{
                marginTop: "20px",
                padding: "20px",
                borderRadius: "10px",
                background: "#160020",
                border: "1px solid #70418A",
              }}
            >
              <h3 style={{ color: "#DDAAFF" }}>
                PAYMENT STATUS
              </h3>

              <p
                style={{
                  color: "#C9ACD8",
                  marginTop: "8px",
                  lineHeight: "1.7",
                }}
              >
                {application.paymentStatus ===
                "Awaiting admin confirmation"
                  ? "Your simulated payment has been submitted and is awaiting admin confirmation."
                  : "Your platform fee has not yet been submitted in this demo."}
              </p>
            </div>

            {application.paymentStatus === "Not started" && (
              <button
                style={primaryButtonStyle}
                onClick={async () => {
                  const saved = await updateApplication(
                    application.id,
                    {
                      paymentStatus: "Awaiting admin confirmation",
                      paymentSubmittedAt: new Date().toISOString(),
                      status: "Payment submitted",
                    }
                  );

                  if (saved) {
                    setCurrentPage("developerRoom");
                  }
                }}
              >
                SIMULATE PAYMENT SUBMISSION
              </button>
            )}

            {application.paymentStatus ===
              "Awaiting admin confirmation" && (
              <p
                style={{
                  color: "#DDAAFF",
                  textAlign: "center",
                  marginTop: "22px",
                  lineHeight: "1.7",
                }}
              >
                PAYMENT SUBMITTED — WAITING FOR FORJAR ADMIN
              </p>
            )}

            <p
              style={{
                color: "#A98BB7",
                fontSize: "12px",
                lineHeight: "1.7",
                marginTop: "20px",
                textAlign: "center",
              }}
            >
              LOCAL PROTOTYPE ONLY. THIS BUTTON DOES NOT SEND SOL OR
              CONNECT TO A WALLET.
            </p>
          </section>
        </div>
      </main>
    );
  }

  // ADMIN REVIEW DASHBOARD — the database role and RLS are the security boundary.
  if (currentPage === "admin" && !isAdmin) {
    return (
      <main style={pageStyle}>
        <section
          style={{
            ...panelStyle,
            maxWidth: "650px",
            margin: "60px auto",
            textAlign: "center",
          }}
        >
          <h2 style={{ color: "#DDAAFF" }}>
            ADMIN ACCESS RESTRICTED
          </h2>

          <p
            style={{
              color: "#C9ACD8",
              lineHeight: "1.7",
              marginTop: "12px",
            }}
          >
            Sign in with the FORJAR administrator account to access
            this area.
          </p>

          <button
            style={primaryButtonStyle}
            onClick={() => {
              setAccountMode("login");
              setCurrentPage("account");
            }}
          >
            ADMIN LOGIN
          </button>

          <button
            style={{
              ...backButtonStyle,
              width: "100%",
              marginTop: "15px",
            }}
            onClick={() => setCurrentPage("home")}
          >
            BACK HOME
          </button>
        </section>
      </main>
    );
  }

  if (currentPage === "admin" && isAdmin) {
    const pendingConcepts = applications.filter(
      (a) => a.status === "Pending review"
    ).length;

    const pendingPayments = applications.filter(
      (a) => a.paymentStatus === "Awaiting admin confirmation"
    ).length;

    const pendingTokens = applications.filter(
      (a) => a.status === "Token details submitted"
    ).length;

    const pendingCreations = applications.filter(
      (a) => a.status === "Token creation submitted"
    ).length;

    return (
      <main style={pageStyle}>
        <div style={{ maxWidth: "1050px", margin: "0 auto" }}>
          <button
            style={backButtonStyle}
            onClick={handleLogout}
          >
            LOG OUT
          </button>

          <header style={headingStyle}>
            <img
              src="/images/forjar.png"
              alt="FORJAR"
              style={logoStyle}
            />

            <h1
              style={{
                fontSize: "clamp(30px, 6vw, 52px)",
                letterSpacing: "3px",
                fontWeight: "900",
              }}
            >
              ADMIN REVIEW ROOM
            </h1>

            <p
              style={{
                color: "#DDB5F0",
                marginTop: "15px",
                lineHeight: "1.7",
              }}
            >
              Review developer concepts, platform fee submissions and
              token creation settings.
            </p>
          </header>

          <section
            style={{
              ...panelStyle,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "15px",
              flexWrap: "wrap",
            }}
          >
            {[
              ["APPLICATIONS RECEIVED", applications.length],
              ["CONCEPTS AWAITING REVIEW", pendingConcepts],
              ["PAYMENTS AWAITING REVIEW", pendingPayments],
              ["TOKENS AWAITING REVIEW", pendingTokens],
              [
                "CREATION SETTINGS AWAITING REVIEW",
                pendingCreations,
              ],
            ].map(([label, count]) => (
              <div key={label}>
                <p
                  style={{
                    color: "#C9ACD8",
                    fontSize: "12px",
                    letterSpacing: "1px",
                  }}
                >
                  {label}
                </p>

                <h2
                  style={{
                    color: "#DDAAFF",
                    fontSize: "32px",
                    marginTop: "5px",
                  }}
                >
                  {count}
                </h2>
              </div>
            ))}

            <p
              style={{
                color: "#A98BB7",
                fontSize: "12px",
                maxWidth: "300px",
                lineHeight: "1.6",
              }}
            >
              LIVE DATABASE — administrator access is restricted by
              Supabase authentication and row-level security.
            </p>
          </section>

          {applications.length === 0 ? (
            <section
              style={{
                ...panelStyle,
                textAlign: "center",
                padding: "45px 25px",
              }}
            >
              <h2
                style={{
                  color: "#DDAAFF",
                  fontSize: "24px",
                }}
              >
                NO APPLICATIONS YET
              </h2>

              <p
                style={{
                  color: "#C9ACD8",
                  lineHeight: "1.7",
                  marginTop: "12px",
                }}
              >
                Developer applications will appear here after someone
                submits the application form.
              </p>
            </section>
          ) : (
            applications.map((application) => {
              const isConceptPending =
                application.status === "Pending review";

              const isPaymentPending =
                application.paymentStatus ===
                "Awaiting admin confirmation";

              const isTokenPending =
                application.status === "Token details submitted";

              const isCreationPending =
                application.status === "Token creation submitted";

              const isRejected =
                application.status.includes("Rejected");

              const isApproved =
                application.status.includes("Approved");

              return (
                <article
                  key={application.id}
                  style={{
                    ...panelStyle,
                    borderColor: isApproved
                      ? "#43C98B"
                      : isRejected
                        ? "#D96A86"
                        : "#A85BD0",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: "15px",
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      <p
                        style={{
                          color: "#BDA3CB",
                          fontSize: "12px",
                          letterSpacing: "1px",
                        }}
                      >
                        PROJECT CONCEPT
                      </p>

                      <h2
                        style={{
                          color: "#E7C9F5",
                          fontSize: "25px",
                          marginTop: "7px",
                        }}
                      >
                        {application.projectName}
                      </h2>

                      <p
                        style={{
                          color: "#C9ACD8",
                          marginTop: "8px",
                          overflowWrap: "anywhere",
                        }}
                      >
                        Submitted by {application.developerName} ·{" "}
                        {application.developerEmail}
                      </p>
                    </div>

                    <span
                      style={{
                        padding: "9px 13px",
                        borderRadius: "20px",
                        background: "#160020",
                        border: "1px solid #70418A",
                        color: isApproved
                          ? "#75E0AE"
                          : isRejected
                            ? "#FF9AAB"
                            : "#E7C9F5",
                        fontWeight: "bold",
                        fontSize: "13px",
                      }}
                    >
                      {application.status.toUpperCase()}
                    </span>
                  </div>

                  <div
                    style={{
                      marginTop: "22px",
                      padding: "18px",
                      borderRadius: "10px",
                      background: "#160020",
                    }}
                  >
                    <p
                      style={{
                        color: "#DDAAFF",
                        fontWeight: "bold",
                      }}
                    >
                      CATEGORY
                    </p>

                    <p
                      style={{
                        color: "#EADCF1",
                        marginTop: "5px",
                      }}
                    >
                      {application.category}
                    </p>

                    <p
                      style={{
                        color: "#DDAAFF",
                        fontWeight: "bold",
                        marginTop: "18px",
                      }}
                    >
                      IDEA DESCRIPTION
                    </p>

                    <p
                      style={{
                        color: "#EADCF1",
                        lineHeight: "1.8",
                        marginTop: "5px",
                        whiteSpace: "pre-wrap",
                      }}
                    >
                      {application.projectIdea}
                    </p>

                    <p
                      style={{
                        color: "#9275A2",
                        fontSize: "12px",
                        marginTop: "18px",
                      }}
                    >
                      SUBMITTED: {application.submittedAt}
                    </p>
                  </div>

                  {isConceptPending && (
                    <div
                      style={{
                        display: "flex",
                        gap: "12px",
                        flexWrap: "wrap",
                        marginTop: "22px",
                      }}
                    >
                      <button
                        style={{
                          ...primaryButtonStyle,
                          flex: "1 1 180px",
                          marginTop: 0,
                          background:
                            "linear-gradient(90deg, #087A50, #22B879)",
                        }}
                        onClick={() =>
                          updateApplicationStatus(
                            application.id,
                            "Approved"
                          )
                        }
                      >
                        APPROVE CONCEPT
                      </button>

                      <button
                        style={{
                          ...backButtonStyle,
                          flex: "1 1 180px",
                          borderColor: "#D96A86",
                          color: "#FFB4C2",
                        }}
                        onClick={() =>
                          updateApplicationStatus(
                            application.id,
                            "Rejected"
                          )
                        }
                      >
                        REJECT CONCEPT
                      </button>
                    </div>
                  )}

                  {isPaymentPending && (
                    <div
                      style={{
                        marginTop: "25px",
                        padding: "22px",
                        borderRadius: "12px",
                        background: "#21002F",
                        border: "1px solid #A85BD0",
                      }}
                    >
                      <p
                        style={{
                          color: "#DDAAFF",
                          fontSize: "12px",
                          fontWeight: "bold",
                          letterSpacing: "1px",
                        }}
                      >
                        PLATFORM FEE PAYMENT SUBMISSION
                      </p>

                      <h2
                        style={{
                          color: "#E7C9F5",
                          fontSize: "30px",
                          marginTop: "12px",
                        }}
                      >
                        $1,000
                      </h2>

                      <p
                        style={{
                          color: "#C9ACD8",
                          marginTop: "6px",
                        }}
                      >
                        SOL equivalent · Platform fee
                      </p>

                      <div
                        style={{
                          marginTop: "18px",
                          padding: "15px",
                          background: "#160020",
                          borderRadius: "8px",
                        }}
                      >
                        <p
                          style={{
                            color: "#DDAAFF",
                            fontWeight: "bold",
                          }}
                        >
                          PAYMENT PURPOSE
                        </p>

                        <p
                          style={{
                            color: "#E7C9F5",
                            marginTop: "6px",
                          }}
                        >
                          Founder wallet — platform fee.
                        </p>

                        <p
                          style={{
                            color: "#A98BB7",
                            fontSize: "12px",
                            marginTop: "12px",
                          }}
                        >
                          SIMULATED SUBMISSION:{" "}
                          {application.paymentSubmittedAt}
                        </p>
                      </div>

                      <p
                        style={{
                          color: "#C9ACD8",
                          lineHeight: "1.7",
                          marginTop: "15px",
                        }}
                      >
                        This is a local demo payment submission. No
                        blockchain transaction or SOL transfer has
                        taken place.
                      </p>

                      <div
                        style={{
                          display: "flex",
                          gap: "12px",
                          flexWrap: "wrap",
                          marginTop: "18px",
                        }}
                      >
                        <button
                          style={{
                            ...primaryButtonStyle,
                            flex: "1 1 180px",
                            marginTop: 0,
                            background:
                              "linear-gradient(90deg, #087A50, #22B879)",
                          }}
                          onClick={() =>
                            updateApplication(application.id, {
                              paymentStatus: "Confirmed",
                              paymentConfirmedAt:
                                new Date().toLocaleString(),
                              status: "Token details submitted",
                            })
                          }
                        >
                          CONFIRM PLATFORM FEE
                        </button>

                        <button
                          style={{
                            ...backButtonStyle,
                            flex: "1 1 180px",
                            borderColor: "#D96A86",
                            color: "#FFB4C2",
                          }}
                          onClick={() =>
                            updateApplication(application.id, {
                              paymentStatus: "Rejected",
                              status: "Platform fee required",
                            })
                          }
                        >
                          REJECT PAYMENT
                        </button>
                      </div>
                    </div>
                  )}

                  {application.paymentStatus === "Confirmed" && (
                    <div
                      style={{
                        marginTop: "20px",
                        padding: "16px",
                        borderRadius: "10px",
                        background: "#10291F",
                        border: "1px solid #43C98B",
                      }}
                    >
                      <p
                        style={{
                          color: "#75E0AE",
                          fontWeight: "bold",
                        }}
                      >
                        PLATFORM FEE CONFIRMED
                      </p>

                      <p
                        style={{
                          color: "#C9ACD8",
                          fontSize: "13px",
                          marginTop: "8px",
                        }}
                      >
                        Confirmed in demo:{" "}
                        {application.paymentConfirmedAt}
                      </p>
                    </div>
                  )}

                  {application.tokenDetails && (
                    <div
                      style={{
                        marginTop: "25px",
                        padding: "22px",
                        borderRadius: "12px",
                        background: "#21002F",
                        border: "1px solid #A85BD0",
                      }}
                    >
                      <p
                        style={{
                          color: "#DDAAFF",
                          fontSize: "12px",
                          fontWeight: "bold",
                          letterSpacing: "1px",
                        }}
                      >
                        SUBMITTED TOKEN DETAILS
                      </p>

                      <h2
                        style={{
                          color: "#E7C9F5",
                          fontSize: "25px",
                          marginTop: "12px",
                        }}
                      >
                        {application.tokenDetails.name}
                      </h2>

                      <p
                        style={{
                          color: "#DDAAFF",
                          fontSize: "18px",
                          fontWeight: "bold",
                          marginTop: "5px",
                        }}
                      >
                        ${application.tokenDetails.symbol}
                      </p>

                      <p
                        style={{
                          color: "#C9ACD8",
                          lineHeight: "1.8",
                          marginTop: "15px",
                          whiteSpace: "pre-wrap",
                        }}
                      >
                        {application.tokenDetails.description}
                      </p>

                      <p
                        style={{
                          color: "#9275A2",
                          fontSize: "12px",
                          marginTop: "15px",
                        }}
                      >
                        SUBMITTED:{" "}
                        {application.tokenDetails.submittedAt}
                      </p>

                      {isTokenPending && (
                        <>
                          <p
                            style={{
                              color: "#E7C9F5",
                              marginTop: "20px",
                              fontWeight: "bold",
                            }}
                          >
                            TOKEN REVIEW REQUIRED
                          </p>

                          <div
                            style={{
                              display: "flex",
                              gap: "12px",
                              flexWrap: "wrap",
                              marginTop: "15px",
                            }}
                          >
                            <button
                              style={{
                                ...primaryButtonStyle,
                                flex: "1 1 180px",
                                marginTop: 0,
                                background:
                                  "linear-gradient(90deg, #087A50, #22B879)",
                              }}
                              onClick={() =>
                                updateApplicationStatus(
                                  application.id,
                                  "Token approved"
                                )
                              }
                            >
                              APPROVE TOKEN DETAILS
                            </button>

                            <button
                              style={{
                                ...backButtonStyle,
                                flex: "1 1 180px",
                                borderColor: "#D96A86",
                                color: "#FFB4C2",
                              }}
                              onClick={() =>
                                updateApplicationStatus(
                                  application.id,
                                  "Token rejected"
                                )
                              }
                            >
                              REJECT TOKEN DETAILS
                            </button>
                          </div>
                        </>
                      )}

                      {application.status === "Token approved" && (
                        <p
                          style={{
                            color: "#75E0AE",
                            marginTop: "20px",
                            fontWeight: "bold",
                          }}
                        >
                          TOKEN DETAILS APPROVED — READY FOR TOKEN
                          CREATION
                        </p>
                      )}

                      {application.status === "Token rejected" && (
                        <p
                          style={{
                            color: "#FF9AAB",
                            marginTop: "20px",
                            fontWeight: "bold",
                          }}
                        >
                          TOKEN DETAILS REJECTED
                        </p>
                      )}
                    </div>
                  )}

                  {application.tokenCreation && (
                    <div
                      style={{
                        marginTop: "25px",
                        padding: "22px",
                        borderRadius: "12px",
                        background: "#21002F",
                        border: "1px solid #A85BD0",
                      }}
                    >
                      <p
                        style={{
                          color: "#DDAAFF",
                          fontSize: "12px",
                          fontWeight: "bold",
                          letterSpacing: "1px",
                        }}
                      >
                        PROPOSED TOKEN CREATION SETTINGS
                      </p>

                      <p
                        style={{
                          color: "#E7C9F5",
                          fontSize: "21px",
                          marginTop: "12px",
                        }}
                      >
                        Supply:{" "}
                        {Number(
                          application.tokenCreation.supply
                        ).toLocaleString()}
                      </p>

                      <p
                        style={{
                          color: "#C9ACD8",
                          marginTop: "8px",
                        }}
                      >
                        Decimals: {application.tokenCreation.decimals}
                      </p>

                      <p
                        style={{
                          color: "#C9ACD8",
                          marginTop: "8px",
                        }}
                      >
                        Community allocation:{" "}
                        {application.tokenCreation.community}%
                      </p>

                      <p
                        style={{
                          color: "#C9ACD8",
                          marginTop: "8px",
                        }}
                      >
                        Liquidity allocation:{" "}
                        {application.tokenCreation.liquidity}%
                      </p>

                      <p
                        style={{
                          color: "#A98BB7",
                          fontSize: "12px",
                          marginTop: "12px",
                        }}
                      >
                        SUBMITTED:{" "}
                        {application.tokenCreation.submittedAt}
                      </p>

                      {isCreationPending && (
                        <>
                          <p
                            style={{
                              color: "#E7C9F5",
                              marginTop: "20px",
                              fontWeight: "bold",
                            }}
                          >
                            TOKEN CREATION REVIEW REQUIRED
                          </p>

                          <div
                            style={{
                              display: "flex",
                              gap: "12px",
                              flexWrap: "wrap",
                              marginTop: "15px",
                            }}
                          >
                            <button
                              style={{
                                ...primaryButtonStyle,
                                flex: "1 1 180px",
                                marginTop: 0,
                                background:
                                  "linear-gradient(90deg, #087A50, #22B879)",
                              }}
                              onClick={() =>
                                updateApplicationStatus(
                                  application.id,
                                  "Token creation approved"
                                )
                              }
                            >
                              APPROVE TOKEN SETTINGS
                            </button>

                            <button
                              style={{
                                ...backButtonStyle,
                                flex: "1 1 180px",
                                borderColor: "#D96A86",
                                color: "#FFB4C2",
                              }}
                              onClick={() =>
                                updateApplicationStatus(
                                  application.id,
                                  "Token creation rejected"
                                )
                              }
                            >
                              REJECT TOKEN SETTINGS
                            </button>
                          </div>
                        </>
                      )}

                      {application.status ===
                        "Token creation approved" && (
                        <p
                          style={{
                            color: "#75E0AE",
                            marginTop: "20px",
                            fontWeight: "bold",
                          }}
                        >
                          TOKEN SETTINGS APPROVED — READY FOR LAUNCH
                          PREPARATION
                        </p>
                      )}

                      {application.status ===
                        "Token creation rejected" && (
                        <p
                          style={{
                            color: "#FF9AAB",
                            marginTop: "20px",
                            fontWeight: "bold",
                          }}
                        >
                          TOKEN CREATION SETTINGS REJECTED
                        </p>
                      )}
                    </div>
                  )}

                  {!isConceptPending &&
                    !isPaymentPending &&
                    !isTokenPending &&
                    !isCreationPending &&
                    !application.tokenDetails && (
                      <p
                        style={{
                          color: "#C9ACD8",
                          marginTop: "20px",
                          lineHeight: "1.6",
                        }}
                      >
                        {application.status === "Approved"
                          ? "This concept has been approved. The developer can now submit token details."
                          : "This concept has been rejected."}
                      </p>
                    )}
                </article>
              );
            })
          )}
        </div>
      </main>
    );
  }

  // HOMEPAGE
  return (
    <main className="homepage">
      <section className="hero">
        <img
          src="/images/forjar.png"
          alt="FORJAR"
          className="forjar-logo"
        />

        <p className="hero-description">
          THE HOME OF ORIGINAL MEMES
        </p>

        <div className="hero-message">
          <p>Not copied. FORGED.</p>
          <p>
            Bring an idea. Build a community. Give it a launch.
          </p>
        </div>
      </section>

      <section className="action-section">
        <div className="action-card">
          <img
            src="/images/coin.png"
            alt=""
            className="action-coin"
          />

          <h2 className="launch-title">Launch A Coin</h2>

          <button
            className="image-button"
            type="button"
            aria-label="Launch a coin"
            onClick={() => {
              if (emailVerified) {
                setCurrentPage(
                  getDeveloperApplication()
                    ? "developerRoom"
                    : "apply"
                );
              } else {
                openAccountPage();
              }
            }}
          >
            <img src="/images/traingle.png" alt="" />
          </button>
        </div>

        <div className="action-card">
          <img
            src="/images/coin.png"
            alt=""
            className="action-coin"
          />

          <h2 className="trade-title">TRADE A COIN</h2>

          <button
            className="image-button candle-button"
            type="button"
            aria-label="Trade a coin"
            onClick={() => {
              setWalletMessage("");
              setShowWalletPrompt(true);
            }}
          >
            <img src="/images/candle.png" alt="" />
          </button>
        </div>
      </section>

      <section className="about-section">
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "22px",
          }}
        >
          <button
            className="about-link"
            onClick={() => setCurrentPage("about")}
          >
            ABOUT FORJAR
          </button>

          {authUser && (
            <button
              className="about-link"
              onClick={handleLogout}
            >
              LOG OUT
            </button>
          )}
        </div>
      </section>

      {showWalletPrompt && (
        <div
          onClick={() => setShowWalletPrompt(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(5, 0, 10, 0.82)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            padding: "20px",
            backdropFilter: "blur(6px)",
          }}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "430px",
              padding: "32px 25px",
              borderRadius: "18px",
              background:
                "linear-gradient(145deg, #260039, #100018)",
              border: "1px solid #A85BD0",
              boxShadow: "0 15px 60px rgba(0, 0, 0, 0.55)",
              textAlign: "center",
              color: "white",
            }}
          >
            <img
              src="/images/forjar.png"
              alt="FORJAR"
              style={{
                width: "145px",
                objectFit: "contain",
                marginBottom: "15px",
              }}
            />

            <h2
              style={{
                fontSize: "24px",
                letterSpacing: "2px",
                color: "#E7C9F5",
              }}
            >
              CONNECT WALLET
            </h2>

            <p
              style={{
                color: "#C9ACD8",
                lineHeight: "1.7",
                marginTop: "13px",
              }}
            >
              Connect a wallet to enter the FORJAR trading terminal.
            </p>

            {connectedWallet ? (
              <div
                style={{
                  marginTop: "25px",
                  padding: "18px",
                  border: "1px solid #70418A",
                  borderRadius: "12px",
                  background: "rgba(30, 0, 45, 0.45)",
                  textAlign: "left",
                }}
              >
                <p
                  style={{
                    color: "#DDAAFF",
                    fontSize: "12px",
                    letterSpacing: "1px",
                    margin: "0 0 10px",
                  }}
                >
                  DEVNET WALLET CONNECTED
                </p>
                <p
                  style={{
                    color: "white",
                    fontSize: "12px",
                    lineHeight: "1.6",
                    overflowWrap: "anywhere",
                    margin: "0 0 10px",
                  }}
                >
                  {connectedWallet.publicKey}
                </p>
                <p style={{ color: "white", fontSize: "13px", margin: "0 0 16px" }}>
                  Devnet balance: {connectedWallet.balance.toFixed(4)} TEST SOL
                </p>
                <button
                  type="button"
                  style={backButtonStyle}
                  onClick={handleWalletDisconnect}
                  disabled={walletLoading}
                >
                  {walletLoading ? "PLEASE WAIT..." : "DISCONNECT WALLET"}
                </button>
              </div>
            ) : (
              <button
                type="button"
                style={{
                  ...primaryButtonStyle,
                  marginTop: "25px",
                  opacity: walletLoading ? 0.7 : 1,
                  cursor: walletLoading ? "wait" : "pointer",
                }}
                onClick={handleWalletConnect}
                disabled={walletLoading}
              >
                {walletLoading ? "CONNECTING..." : "CONNECT DEVNET WALLET"}
              </button>
            )}

            {walletMessage && (
              <p
                style={{
                  color: "#DDAAFF",
                  fontSize: "13px",
                  lineHeight: "1.6",
                  marginTop: "15px",
                }}
              >
                {walletMessage}
              </p>
            )}

            <button
              type="button"
              style={{
                ...backButtonStyle,
                width: "100%",
                marginTop: "15px",
                borderColor: "#70418A",
              }}
              onClick={() => setShowWalletPrompt(false)}
            >
              CANCEL
            </button>

            <p
              style={{
                color: "#9275A2",
                fontSize: "11px",
                marginTop: "20px",
                letterSpacing: "1px",
              }}
            >
              FORJAR DEVNET TEST • TEST SOL ONLY
            </p>
          </div>
        </div>
      )}
    </main>
  );
}

export default App;