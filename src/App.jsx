import { useEffect, useState } from "react";
import { supabase, uploadTokenMetadata } from "./supabase";
import {
  connectWallet,
  disconnectWallet,
  sendPlatformFee,
  verifyPlatformFeeTransaction,
  PLATFORM_FEE_SOL,
  PLATFORM_FEE_RECIPIENT,
  createDevnetToken,
  inspectExistingMeteoraDevnetPool,
} from "./wallet";
import {
  createTokenMetadataOnDevnet,
  inspectTokenMetadataOnDevnet,
} from "./tokenMetadata";
import "./App.css";

function App() {
  const [currentPage, setCurrentPage] = useState("home");
  const [showWalletPrompt, setShowWalletPrompt] = useState(false);
  const [walletMessage, setWalletMessage] = useState("");
  const [connectedWallet, setConnectedWallet] = useState(null);
  const [walletLoading, setWalletLoading] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState("");
  const [paymentVerificationLoading, setPaymentVerificationLoading] = useState(false);
  const [tokenMintLoading, setTokenMintLoading] = useState(false);
  const [tokenMintMessage, setTokenMintMessage] = useState("");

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

  // Read-only audit of the already-created Damn (DMN) Devnet token and pool.
  // This only reads chain state; it does not submit or sign a transaction.
  const handleAdminAuditExistingDamn = async () => {
    setAdminAuditLoading(true);
    setAdminAuditMessage("");
    setAdminAuditResult(null);

    try {
      const wallet = await connectWallet();
      setConnectedWallet(wallet);

      const result = await inspectExistingMeteoraDevnetPool({
        expectedOwner: "2s1zUwNiuwukDEDt6pu7xJE7ArXEqzxXe6yR99jKKPM4",
        tokenMint: "5R7Kk9it8E9SDqmyWt3mueBVrPdmku4rSKFaKsu3HPFG",
        poolAddress: "A8y7nYjtgMbVLrBAu6Lumkprr3nLqsoKKHtK1xCLC3Zg",
      });

      setAdminAuditResult(result);
      setAdminAuditMessage(
        "Read-only Devnet audit completed. No token, pool, liquidity or wallet transaction was changed."
      );
    } catch (error) {
      setAdminAuditMessage(
        error?.message || "Could not inspect the existing Damn Devnet token and pool."
      );
    } finally {
      setAdminAuditLoading(false);
    }
  };

  // EXISTING DMN METAPLEX METADATA — Devnet only.
  // Inspection is read-only. Metadata JSON upload and on-chain creation are
  // separate actions so the wallet transaction is never triggered implicitly.
  const handleInspectDamnMetadata = async () => {
    setDamnMetadataLoading(true);
    setDamnMetadataMessage("");
    setDamnMetadataResult(null);

    try {
      const result = await inspectTokenMetadataOnDevnet(
        "5R7Kk9it8E9SDqmyWt3mueBVrPdmku4rSKFaKsu3HPFG"
      );
      setDamnMetadataResult(result);
      setDamnMetadataMessage(
        result.exists
          ? "A Metaplex metadata account already exists. No transaction was sent."
          : "No Metaplex metadata account exists yet. Inspection was read-only."
      );
    } catch (error) {
      setDamnMetadataMessage(
        error?.message || "Could not inspect DMN metadata."
      );
    } finally {
      setDamnMetadataLoading(false);
    }
  };

  const handleUploadDamnMetadataJson = async () => {
    setDamnMetadataUploadLoading(true);
    setDamnMetadataMessage("");

    try {
      const uploaded = await uploadTokenMetadata({
        applicationId: "0cbde717-7e91-4271-8b7c-f50224668bd2",
        tokenName: "Damn",
        tokenSymbol: "DMN",
        description: "damn you bro",
        logoUrl: "https://sxpyswtbzgivccmjcgjo.supabase.co/storage/v1/object/public/concept-images/0cbde717-7e91-4271-8b7c-f50224668bd2/token-logos/1797608537547-screenshot-20261212-085320.png",
      });

      if (!uploaded?.metadataUri) {
        throw new Error("Metadata JSON upload did not return a metadata URI.");
      }

      setDamnMetadataUri(uploaded.metadataUri);
      setDamnMetadataMessage(
        "Metadata JSON uploaded to Supabase. No blockchain transaction has been sent."
      );
    } catch (error) {
      setDamnMetadataMessage(
        error?.message || "Could not upload the DMN metadata JSON."
      );
    } finally {
      setDamnMetadataUploadLoading(false);
    }
  };

  const handleCreateDamnMetadata = async () => {
    if (!damnMetadataUri) {
      setDamnMetadataMessage("Upload the metadata JSON first.");
      return;
    }

    setDamnMetadataCreateLoading(true);
    setDamnMetadataMessage("");

    try {
      const result = await createTokenMetadataOnDevnet({
        expectedOwner: "2s1zUwNiuwukDEDt6pu7xJE7ArXEqzxXe6yR99jKKPM4",
        tokenMint: "5R7Kk9it8E9SDqmyWt3mueBVrPdmku4rSKFaKsu3HPFG",
        name: "Damn",
        symbol: "DMN",
        metadataUri: damnMetadataUri,
      });

      setDamnMetadataResult(result);
      setDamnMetadataMessage(
        result.alreadyExists
          ? "Metadata already exists. No transaction was sent."
          : "Devnet metadata transaction confirmed and metadata account verified."
      );
    } catch (error) {
      setDamnMetadataMessage(
        error?.message || "Could not create DMN metadata on Devnet."
      );
    } finally {
      setDamnMetadataCreateLoading(false);
    }
  };

  // DEVELOPER ACCOUNT
  const [accountMode, setAccountMode] = useState("signup");
  const [developerAccount, setDeveloperAccount] = useState(null);
  const [accountName, setAccountName] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const [accountPassword, setAccountPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accountMessage, setAccountMessage] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [recoveryEmailSent, setRecoveryEmailSent] = useState(false);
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
  const [conceptImage, setConceptImage] = useState(null);
  const [conceptImagePreview, setConceptImagePreview] = useState("");
  const [applicationSubmitting, setApplicationSubmitting] = useState(false);
  const [applications, setApplications] = useState([]);

  useEffect(() => {
    if (!conceptImage) {
      setConceptImagePreview("");
      return undefined;
    }

    const previewUrl = URL.createObjectURL(conceptImage);
    setConceptImagePreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [conceptImage]);

  // TOKEN DETAILS
  const [tokenName, setTokenName] = useState("");
  const [tokenSymbol, setTokenSymbol] = useState("");
  const [tokenDescription, setTokenDescription] = useState("");
  const [tokenLogo, setTokenLogo] = useState(null);
  const [tokenLogoPreview, setTokenLogoPreview] = useState("");
  const [tokenUploadLoading, setTokenUploadLoading] = useState(false);
  const [mintAddress, setMintAddress] = useState("");
  const [mintTransaction, setMintTransaction] = useState("");
  const [developerWalletAddress, setDeveloperWalletAddress] = useState("");
  const [dexName, setDexName] = useState("");
  const [poolAddress, setPoolAddress] = useState("");
  const [poolTransaction, setPoolTransaction] = useState("");
  const [liquiditySolAmount, setLiquiditySolAmount] = useState("1");
  const [liquidityTokenAmount, setLiquidityTokenAmount] = useState("");
  const [poolCreationLoading, setPoolCreationLoading] = useState(false);
  const [poolCreationMessage, setPoolCreationMessage] = useState("");
  const [poolInspectionLoading, setPoolInspectionLoading] = useState(false);
  const [poolInspectionMessage, setPoolInspectionMessage] = useState("");
  const [poolInspectionResult, setPoolInspectionResult] = useState(null);
  const [adminAuditLoading, setAdminAuditLoading] = useState(false);
  const [adminAuditMessage, setAdminAuditMessage] = useState("");
  const [adminAuditResult, setAdminAuditResult] = useState(null);
  const [damnMetadataLoading, setDamnMetadataLoading] = useState(false);
  const [damnMetadataUploadLoading, setDamnMetadataUploadLoading] = useState(false);
  const [damnMetadataCreateLoading, setDamnMetadataCreateLoading] = useState(false);
  const [damnMetadataMessage, setDamnMetadataMessage] = useState("");
  const [damnMetadataResult, setDamnMetadataResult] = useState(null);
  const [damnMetadataUri, setDamnMetadataUri] = useState("");

  useEffect(() => {
    if (!tokenLogo) {
      setTokenLogoPreview("");
      return undefined;
    }

    const previewUrl = URL.createObjectURL(tokenLogo);
    setTokenLogoPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [tokenLogo]);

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
    conceptImagePath: row.concept_image_path || null,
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
    paymentTxSignature: row.payment_tx_signature || null,
    paymentSenderWallet: row.payment_sender_wallet || null,
    paymentRecipientWallet: row.payment_recipient_wallet || null,
    paymentAmountSol: row.payment_amount_sol == null
      ? null
      : Number(row.payment_amount_sol),
    paymentNetwork: row.payment_network || null,
  });

  const getConceptImageUrl = (imagePath) => {
    if (!imagePath) return "";
    return supabase.storage.from("concept-images").getPublicUrl(imagePath)
      .data.publicUrl;
  };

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
      (event, session) => {
        const user = session?.user || null;
        setAuthUser(user);

        if (active) {
          if (event === "PASSWORD_RECOVERY") {
            setNewPassword("");
            setConfirmNewPassword("");
            setAccountMessage("");
            setCurrentPage("resetPassword");
            return;
          }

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

    if (
      Object.prototype.hasOwnProperty.call(changes, "paymentTxSignature")
    ) {
      databaseChanges.payment_tx_signature = changes.paymentTxSignature;
    }

    if (
      Object.prototype.hasOwnProperty.call(changes, "paymentSenderWallet")
    ) {
      databaseChanges.payment_sender_wallet = changes.paymentSenderWallet;
    }

    if (
      Object.prototype.hasOwnProperty.call(changes, "paymentRecipientWallet")
    ) {
      databaseChanges.payment_recipient_wallet = changes.paymentRecipientWallet;
    }

    if (
      Object.prototype.hasOwnProperty.call(changes, "paymentAmountSol")
    ) {
      databaseChanges.payment_amount_sol = changes.paymentAmountSol;
    }

    if (
      Object.prototype.hasOwnProperty.call(changes, "paymentNetwork")
    ) {
      databaseChanges.payment_network = changes.paymentNetwork;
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
    setAccountMessage("");
    const saved = await updateApplication(id, { status });
    if (saved) {
      setAccountMessage(`Application status updated to ${status}.`);
    }
    return saved;
  };

  const handlePlatformFeePayment = async (application) => {
    setPaymentLoading(true);
    setPaymentMessage("");

    try {
      if (!connectedWallet?.publicKey) {
        throw new Error("Connect your Phantom Devnet wallet before paying.");
      }

      const payment = await sendPlatformFee(connectedWallet.publicKey);

      const saved = await updateApplication(application.id, {
        paymentStatus: "Awaiting admin confirmation",
        paymentSubmittedAt: new Date().toISOString(),
        paymentTxSignature: payment.signature,
        paymentSenderWallet: payment.sender,
        paymentRecipientWallet: payment.recipient,
        paymentAmountSol: payment.amountSol,
        paymentNetwork: payment.network,
        status: "Payment submitted",
      });

      if (saved) {
        setPaymentMessage("Devnet transfer sent and recorded. FORJAR admin must verify it on-chain.");
        setCurrentPage("developerRoom");
      } else {
        setPaymentMessage(`The Devnet transfer was sent, but FORJAR could not save its record. Do not send it again. Transaction signature: ${payment.signature}`);
      }
    } catch (error) {
      setPaymentMessage(error?.message || "The Devnet payment could not be completed.");
    } finally {
      setPaymentLoading(false);
    }
  };

  const handleConfirmPlatformFee = async (application) => {
    setPaymentVerificationLoading(true);
    setPaymentMessage("");

    try {
      if (!application.paymentTxSignature || !application.paymentSenderWallet) {
        throw new Error("This application has no recorded transaction signature and sender wallet.");
      }

      if (
        application.paymentRecipientWallet !== PLATFORM_FEE_RECIPIENT ||
        Number(application.paymentAmountSol) !== PLATFORM_FEE_SOL ||
        application.paymentNetwork !== "Devnet"
      ) {
        throw new Error("The saved payment details do not match FORJAR's configured Devnet test payment.");
      }

      await verifyPlatformFeeTransaction({
        signature: application.paymentTxSignature,
        expectedSender: application.paymentSenderWallet,
        expectedRecipient: PLATFORM_FEE_RECIPIENT,
        expectedAmountSol: PLATFORM_FEE_SOL,
      });

      const saved = await updateApplication(application.id, {
        paymentStatus: "Confirmed",
        paymentConfirmedAt: new Date().toISOString(),
        status: "Approved",
      });

      if (saved) {
        setPaymentMessage("On-chain Devnet transfer verified. Platform fee confirmed; token details are now unlocked.");
      }
    } catch (error) {
      setPaymentMessage(error?.message || "On-chain verification failed. Payment was not confirmed.");
    } finally {
      setPaymentVerificationLoading(false);
    }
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

  const handlePasswordResetRequest = async (event) => {
    event.preventDefault();
    setAccountMessage("");

    const email = accountEmail.trim().toLowerCase();

    if (!email) {
      setAccountMessage("Enter the email address for your FORJAR account.");
      return;
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/`,
    });

    if (error) {
      setAccountMessage(error.message);
      return;
    }

    setRecoveryEmailSent(true);
    setAccountMessage(
      "If an account exists for that email, Supabase has sent a password reset link. Check your inbox and spam folder."
    );
  };

  const handlePasswordUpdate = async (event) => {
    event.preventDefault();
    setAccountMessage("");

    if (newPassword.length < 8) {
      setAccountMessage("Use a new password with at least 8 characters.");
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setAccountMessage("Your new passwords do not match.");
      return;
    }

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      setAccountMessage(error.message);
      return;
    }

    setNewPassword("");
    setConfirmNewPassword("");
    setAccountPassword("");
    setAccountMessage("Password updated successfully. You can now log in with your new password.");

    await supabase.auth.signOut();
    setAccountMode("login");
    setCurrentPage("account");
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
    ["apply", "developerRoom", "tokenSubmit", "payment"].includes(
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

  // DEVNET PLATFORM FEE PAYMENT
  if (currentPage === "payment") {
    const application = getDeveloperApplication();
    const paymentAvailable = application &&
      (application.status === "Platform fee required" ||
        (application.status === "Approved" && application.paymentStatus !== "Confirmed"));

    return (
      <main style={pageStyle}>
        <div style={{ maxWidth: "760px", margin: "0 auto" }}>
          <button style={backButtonStyle} onClick={() => setCurrentPage("developerRoom")}>
            ← BACK TO LAUNCH ROOM
          </button>
          <header style={headingStyle}>
            <img src="/images/forjar.png" alt="FORJAR" style={logoStyle} />
            <h1 style={{ fontSize: "clamp(30px, 6vw, 48px)", letterSpacing: "3px", fontWeight: "900" }}>
              PLATFORM FEE PAYMENT
            </h1>
            <p style={{ color: "#DDB5F0", marginTop: "14px", lineHeight: "1.7" }}>
              Complete the FORJAR platform-fee test transfer on Solana Devnet.
            </p>
          </header>

          {!paymentAvailable ? (
            <section style={{ ...panelStyle, textAlign: "center" }}>
              <h2 style={{ color: "#DDAAFF" }}>PAYMENT STEP NOT AVAILABLE</h2>
              <p style={{ color: "#C9ACD8", lineHeight: "1.7", marginTop: "12px" }}>
                This step is available after your concept has been approved and before the platform fee is confirmed.
              </p>
              <button style={primaryButtonStyle} onClick={() => setCurrentPage("developerRoom")}>
                RETURN TO LAUNCH ROOM
              </button>
            </section>
          ) : (
            <section style={panelStyle}>
              <div style={{ padding: "16px", background: "#21002F", border: "1px solid #A85BD0", borderRadius: "10px" }}>
                <strong style={{ color: "#DDAAFF" }}>DEVNET TEST ONLY</strong>
                <p style={{ color: "#C9ACD8", marginTop: "8px", lineHeight: "1.7", fontSize: "14px" }}>
                  Devnet SOL has no monetary value. This is a test transfer, not a mainnet payment.
                </p>
              </div>
              <h2 style={{ color: "#E7C9F5", marginTop: "24px" }}>{application.projectName}</h2>
              <p style={{ color: "#C9ACD8", marginTop: "12px", lineHeight: "1.7" }}>
                Test amount: <strong>{PLATFORM_FEE_SOL} DEVNET SOL</strong>
              </p>
              <p style={{ color: "#C9ACD8", marginTop: "8px", lineHeight: "1.7", overflowWrap: "anywhere" }}>
                Admin recipient: {PLATFORM_FEE_RECIPIENT}
              </p>
              {connectedWallet ? (
                <div style={{ marginTop: "18px", padding: "14px", border: "1px solid #43C98B", borderRadius: "9px", background: "#10291F" }}>
                  <strong style={{ color: "#75E0AE" }}>DEVNET WALLET CONNECTED</strong>
                  <p style={{ color: "#C9ACD8", marginTop: "8px", overflowWrap: "anywhere" }}>{connectedWallet.publicKey}</p>
                  <p style={{ color: "#C9ACD8", marginTop: "6px" }}>Balance: {connectedWallet.balance.toFixed(4)} TEST SOL</p>
                </div>
              ) : (
                <button type="button" style={primaryButtonStyle} onClick={handleWalletConnect} disabled={walletLoading}>
                  {walletLoading ? "CONNECTING..." : "CONNECT PHANTOM DEVNET WALLET"}
                </button>
              )}
              {paymentMessage && (
                <p style={{ color: paymentMessage.startsWith("Devnet transfer sent") ? "#75E0AE" : "#FFB4C2", marginTop: "18px", lineHeight: "1.7", overflowWrap: "anywhere" }}>
                  {paymentMessage}
                </p>
              )}
              <button
                type="button"
                disabled={!connectedWallet || paymentLoading}
                style={{ ...primaryButtonStyle, opacity: !connectedWallet || paymentLoading ? 0.6 : 1, cursor: !connectedWallet || paymentLoading ? "not-allowed" : "pointer" }}
                onClick={() => handlePlatformFeePayment(application)}
              >
                {paymentLoading ? "WAITING FOR PHANTOM..." : `SEND ${PLATFORM_FEE_SOL} DEVNET SOL`}
              </button>
              <p style={{ color: "#A98BB7", fontSize: "12px", lineHeight: "1.6", marginTop: "14px" }}>
                Check the wallet address and amount in Phantom before approving. After the transfer, admin must verify the transaction on Devnet.
              </p>
            </section>
          )}
        </div>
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

  // PASSWORD RESET REQUEST
  if (currentPage === "forgotPassword") {
    return (
      <main style={pageStyle}>
        <div style={{ maxWidth: "650px", margin: "0 auto" }}>
          <button
            style={backButtonStyle}
            onClick={() => {
              setRecoveryEmailSent(false);
              setAccountMessage("");
              setCurrentPage("account");
            }}
          >
            ← BACK TO LOGIN
          </button>

          <header style={headingStyle}>
            <img src="/images/forjar.png" alt="FORJAR" style={logoStyle} />
            <h1 style={{ fontSize: "clamp(28px, 6vw, 45px)", letterSpacing: "2px" }}>
              RESET YOUR PASSWORD
            </h1>
            <p style={{ color: "#DDB5F0", marginTop: "15px" }}>
              Enter the email address connected to your FORJAR account.
            </p>
          </header>

          <section style={panelStyle}>
            <form onSubmit={handlePasswordResetRequest}>
              <label style={labelStyle}>
                EMAIL ADDRESS
                <input
                  style={inputStyle}
                  type="email"
                  placeholder="Your account email"
                  value={accountEmail}
                  onChange={(event) => setAccountEmail(event.target.value)}
                  required
                />
              </label>

              {accountMessage && (
                <p style={{ color: recoveryEmailSent ? "#75E0AE" : "#FF9AAB", marginTop: "18px", lineHeight: "1.7" }}>
                  {accountMessage}
                </p>
              )}

              <button type="submit" style={primaryButtonStyle}>
                SEND RESET LINK
              </button>
            </form>
          </section>
        </div>
      </main>
    );
  }

  // SET NEW PASSWORD AFTER OPENING THE EMAIL LINK
  if (currentPage === "resetPassword") {
    return (
      <main style={pageStyle}>
        <div style={{ maxWidth: "650px", margin: "0 auto" }}>
          <header style={headingStyle}>
            <img src="/images/forjar.png" alt="FORJAR" style={logoStyle} />
            <h1 style={{ fontSize: "clamp(28px, 6vw, 45px)", letterSpacing: "2px" }}>
              CREATE A NEW PASSWORD
            </h1>
            <p style={{ color: "#DDB5F0", marginTop: "15px" }}>
              Choose a new password for your FORJAR account.
            </p>
          </header>

          <section style={panelStyle}>
            <form onSubmit={handlePasswordUpdate}>
              <label style={labelStyle}>
                NEW PASSWORD
                <input
                  style={inputStyle}
                  type={showPasswords ? "text" : "password"}
                  placeholder="At least 8 characters"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  minLength={8}
                  autoComplete="new-password"
                  required
                />
              </label>

              <label style={labelStyle}>
                CONFIRM NEW PASSWORD
                <input
                  style={inputStyle}
                  type={showPasswords ? "text" : "password"}
                  placeholder="Enter the new password again"
                  value={confirmNewPassword}
                  onChange={(event) => setConfirmNewPassword(event.target.value)}
                  minLength={8}
                  autoComplete="new-password"
                  required
                />
              </label>

              <button
                type="button"
                onClick={() => setShowPasswords((visible) => !visible)}
                style={{
                  display: "block",
                  margin: "8px 0 16px",
                  padding: "6px 0",
                  background: "transparent",
                  border: "none",
                  color: "#DDAAFF",
                  cursor: "pointer",
                  fontSize: "13px",
                }}
              >
                {showPasswords ? "HIDE PASSWORDS" : "SHOW PASSWORDS"}
              </button>
              {accountMessage && (
                <p style={{ color: "#FF9AAB", marginTop: "18px", lineHeight: "1.7" }}>
                  {accountMessage}
                </p>
              )}

              <button type="submit" style={primaryButtonStyle}>
                UPDATE PASSWORD
              </button>
            </form>
          </section>
        </div>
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
                      type={showPasswords ? "text" : "password"}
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
                      type={showPasswords ? "text" : "password"}
                      placeholder="Enter your password again"
                      value={confirmPassword}
                      onChange={(event) =>
                        setConfirmPassword(event.target.value)
                      }
                      minLength={6}
                      required
                    />
                  <button
                    type="button"
                    onClick={() => setShowPasswords((visible) => !visible)}
                    style={{
                      display: "block",
                      margin: "8px 0 16px",
                      padding: "6px 0",
                      background: "transparent",
                      border: "none",
                      color: "#DDAAFF",
                      cursor: "pointer",
                      fontSize: "13px",
                    }}
                  >
                    {showPasswords ? "HIDE PASSWORDS" : "SHOW PASSWORDS"}
                  </button>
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
                      type={showPasswords ? "text" : "password"}
                      placeholder="Your password"
                      value={accountPassword}
                      onChange={(event) =>
                        setAccountPassword(event.target.value)
                      }
                      required
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => setShowPasswords((visible) => !visible)}
                    style={{
                      display: "block",
                      margin: "8px 0 16px",
                      padding: "6px 0",
                      background: "transparent",
                      border: "none",
                      color: "#DDAAFF",
                      cursor: "pointer",
                      fontSize: "13px",
                    }}
                  >
                    {showPasswords ? "HIDE PASSWORDS" : "SHOW PASSWORDS"}
                  </button>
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

                  <button
                    type="button"
                    onClick={() => {
                      setAccountMessage("");
                      setRecoveryEmailSent(false);
                      setCurrentPage("forgotPassword");
                    }}
                    style={{
                      display: "block",
                      margin: "18px auto 0",
                      padding: "8px",
                      background: "transparent",
                      border: "none",
                      color: "#DDAAFF",
                      textDecoration: "underline",
                      cursor: "pointer",
                      fontSize: "14px",
                    }}
                  >
                    Forgot password?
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
                onSubmit={async (event) => {
                  event.preventDefault();
                  if (applicationSubmitting) return;

                  if (!conceptImage) {
                    setAccountMessage("Please upload your project's meme image before submitting.");
                    return;
                  }

                  setApplicationSubmitting(true);
                  setAccountMessage("");
                  let uploadedImagePath = null;

                  try {
                    const extension = conceptImage.name.split(".").pop()?.toLowerCase() || "png";
                    const safeExtension = /^[a-z0-9]+$/.test(extension) ? extension : "png";
                    uploadedImagePath = `${authUser.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${safeExtension}`;

                    const { error: uploadError } = await supabase.storage
                      .from("concept-images")
                      .upload(uploadedImagePath, conceptImage, {
                        cacheControl: "3600",
                        upsert: false,
                        contentType: conceptImage.type,
                      });

                    if (uploadError) {
                      throw new Error(`Image upload failed: ${uploadError.message}`);
                    }

                    const { data, error } = await supabase
                      .from("developer_applications")
                      .insert({
                        developer_id: authUser.id,
                        developer_name: developerName.trim(),
                        developer_email: authUser.email,
                        concept_name: projectName.trim(),
                        category,
                        concept_description: projectIdea.trim(),
                        concept_image_path: uploadedImagePath,
                        status: "Pending review",
                      })
                      .select("*")
                      .single();

                    if (error) {
                      await supabase.storage.from("concept-images").remove([uploadedImagePath]);
                      uploadedImagePath = null;
                      throw new Error(`Application could not be submitted: ${error.message}`);
                    }

                    setApplications((previous) => [
                      fromDatabase(data),
                      ...previous,
                    ]);

                    setAccountMessage("");
                    setSubmitted(true);
                    setConceptImage(null);
                  } catch (error) {
                    setAccountMessage(error?.message || "The application could not be submitted.");
                  } finally {
                    setApplicationSubmitting(false);
                  }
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

                <label style={labelStyle}>
                  UPLOAD YOUR PROJECT'S MEME IMAGE
                  <input
                    style={{
                      ...inputStyle,
                      padding: "12px",
                      cursor: "pointer",
                    }}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    required
                    onChange={(event) => {
                      const file = event.target.files?.[0] || null;
                      if (!file) {
                        setConceptImage(null);
                        return;
                      }

                      const allowedTypes = ["image/png", "image/jpeg", "image/webp", "image/gif"];
                      if (!allowedTypes.includes(file.type)) {
                        setConceptImage(null);
                        event.target.value = "";
                        setAccountMessage("Use a PNG, JPG, WEBP or GIF image.");
                        return;
                      }

                      if (file.size > 5 * 1024 * 1024) {
                        setConceptImage(null);
                        event.target.value = "";
                        setAccountMessage("The image must be 5 MB or smaller.");
                        return;
                      }

                      setAccountMessage("");
                      setConceptImage(file);
                    }}
                  />
                  <span style={{ display: "block", color: "#A98BB7", fontSize: "12px", marginTop: "8px", fontWeight: "normal", letterSpacing: 0 }}>
                    Required for initial review. PNG, JPG, WEBP or GIF · Maximum 5 MB.
                  </span>
                </label>

                {conceptImagePreview && (
                  <div style={{ marginTop: "18px", padding: "15px", background: "#160020", border: "1px solid #70418A", borderRadius: "10px" }}>
                    <p style={{ color: "#DDAAFF", fontWeight: "bold", marginBottom: "10px" }}>IMAGE PREVIEW</p>
                    <img
                      src={conceptImagePreview}
                      alt="Preview of the uploaded project meme"
                      style={{ display: "block", width: "100%", maxHeight: "320px", objectFit: "contain", borderRadius: "8px" }}
                    />
                    <p style={{ color: "#C9ACD8", fontSize: "12px", marginTop: "10px", overflowWrap: "anywhere" }}>{conceptImage?.name}</p>
                  </div>
                )}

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
                  style={{ ...primaryButtonStyle, opacity: applicationSubmitting ? 0.65 : 1 }}
                  disabled={applicationSubmitting}
                >
                  {applicationSubmitting ? "UPLOADING IMAGE & SUBMITTING..." : "SUBMIT APPLICATION"}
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

              {application.conceptImagePath && (
                <div style={{ marginTop: "20px" }}>
                  <p style={{ color: "#DDAAFF", fontWeight: "bold", marginBottom: "10px" }}>SUBMITTED PROJECT IMAGE</p>
                  <img
                    src={getConceptImageUrl(application.conceptImagePath)}
                    alt={`${application.projectName} concept`}
                    style={{ width: "100%", maxWidth: "520px", maxHeight: "360px", objectFit: "contain", display: "block", borderRadius: "10px", border: "1px solid #70418A", background: "#160020" }}
                  />
                </div>
              )}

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
                        ? "Your concept has passed review. Complete the Devnet platform-fee test transfer before token details are unlocked."
                        : application.status === "Payment submitted"
                          ? "Your platform fee submission is waiting for admin confirmation."
                          : application.status === "Token identity ready"
                              ? "Your token identity is saved. Continue in the launch workspace to create the Devnet mint and prepare liquidity."
                              : application.status === "Token details submitted"
                            ? "Your saved token identity is ready for Devnet mint creation in the launch workspace."
                            : application.status === "Token approved"
                              ? "Your token identity is ready. Continue in the launch workspace to create the Devnet mint."
                              : application.status === "Token rejected"
                                ? "Your token identity needs changes. Reopen the launch workspace to correct it."
                                : application.status ===
                                    "Token creation submitted"
                                  ? "Your token mint and liquidity pool details are waiting for admin verification."
                                  : application.status ===
                                      "Token creation approved"
                                    ? "Your submitted token and pool details have passed FORJAR admin review."
                                    : application.status ===
                                        "Token creation rejected"
                                      ? "Your on-chain submission needs correction. Review the admin feedback and submit the corrected token and pool details again."
                                      : application.status === "Approved" && application.paymentStatus === "Confirmed"
                          ? "Your platform-fee transfer has been verified. Open the Devnet launch workspace to enter token details and create the mint."
                          : application.status === "Approved"
                            ? "Your concept was previously approved. Complete the Devnet test transfer before token details unlock."
                            : "Your concept is being processed."}
                </p>
              </div>

              {application.paymentStatus === "Confirmed" &&
                [
                  "Approved",
                  "Token rejected",
                  "Token identity ready",
                  "Token details submitted",
                  "Token approved",
                  "Token mint created",
                  "Token creation submitted",
                  "Token creation rejected",
                ].includes(application.status) && (
                  <button
                    style={primaryButtonStyle}
                    onClick={() => {
                      setAccountMessage("");
                      setTokenMintMessage("");
                      setCurrentPage("tokenSubmit");
                    }}
                  >
                    OPEN DEVNET LAUNCH WORKSPACE
                  </button>
              )}

              {(application.status === "Platform fee required" ||
                (application.status === "Approved" && application.paymentStatus !== "Confirmed")) && (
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
                    Your Devnet transfer is awaiting on-chain verification by FORJAR admin.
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
                    Your Devnet test transfer has been verified on-chain.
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

                  {application.tokenDetails.logoPath && (
                    <img
                      src={getConceptImageUrl(application.tokenDetails.logoPath)}
                      alt={`${application.tokenDetails.name} token logo`}
                      style={{ width: "130px", height: "130px", objectFit: "contain", display: "block", margin: "18px auto", borderRadius: "14px", background: "#160020", padding: "8px" }}
                    />
                  )}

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
                    TOKEN IDENTITY SAVED — CONTINUE IN THE DEVNET LAUNCH WORKSPACE.
                  </p>
                </div>
              )}

              {["Token identity ready", "Token details submitted", "Token approved"].includes(application.status) &&
                application.tokenDetails && (
                  <div style={{ marginTop: "22px", padding: "20px", borderRadius: "10px", background: "#21002F", border: "1px solid #A85BD0" }}>
                    <h3 style={{ color: "#DDAAFF" }}>TOKEN IDENTITY SAVED</h3>
                    <p style={{ color: "#C9ACD8", lineHeight: "1.7", marginTop: "10px" }}>
                      Your token identity no longer needs a separate admin review. Continue in the launch workspace to create the Devnet mint, then prepare and submit liquidity evidence for final review.
                    </p>
                  </div>
              )}

              {application.status === "Token mint created" && application.tokenDetails?.mintAddress && (
                <div style={{ marginTop: "22px", padding: "20px", borderRadius: "10px", background: "#10291F", border: "1px solid #43C98B" }}>
                  <h3 style={{ color: "#75E0AE" }}>DEVNET TOKEN CREATED</h3>
                  <p style={{ color: "#C9ACD8", marginTop: "10px", lineHeight: "1.7", overflowWrap: "anywhere" }}>Mint address: {application.tokenDetails.mintAddress}</p>
                  <p style={{ color: "#C9ACD8", marginTop: "8px", lineHeight: "1.7", overflowWrap: "anywhere" }}>Creation transaction: {application.tokenDetails.mintTransaction}</p>
                  <a href={`https://explorer.solana.com/address/${application.tokenDetails.mintAddress}?cluster=devnet`} target="_blank" rel="noreferrer" style={{ color: "#DDAAFF", display: "inline-block", marginTop: "12px" }}>View token on Solana Explorer</a>
                  <p style={{ color: "#C9ACD8", marginTop: "14px", lineHeight: "1.7" }}>Next stage: create and fund a separate liquidity pool. The mint alone is not a tradable market.</p>
                  <button style={primaryButtonStyle} onClick={() => { setAccountMessage(""); setCurrentPage("tokenSubmit"); }}>CONTINUE IN LAUNCH WORKSPACE</button>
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

  // UNIFIED DEVNET LAUNCH WORKSPACE:
  // token identity -> SPL mint -> liquidity evidence -> final admin review.
  if (currentPage === "tokenSubmit") {
    const application = getDeveloperApplication();
    const savedToken = application?.tokenDetails || {};
    const hasIdentity = Boolean(savedToken.name && savedToken.symbol && savedToken.description && savedToken.logoPath);
    const hasMint = Boolean(savedToken.mintAddress && savedToken.mintTransaction);
    const paymentConfirmed = application?.paymentStatus === "Confirmed";

    const identityStage = paymentConfirmed && !hasMint &&
      (!hasIdentity || ["Approved", "Token rejected"].includes(application.status));

    const mintStage = paymentConfirmed && hasIdentity && !hasMint &&
      ["Token identity ready", "Token details submitted", "Token approved"].includes(application.status);

    const liquidityStage = paymentConfirmed && hasMint &&
      ["Token mint created", "Token creation submitted", "Token creation rejected"].includes(application.status);

    const handleIdentitySubmit = async (event) => {
      event.preventDefault();
      setAccountMessage("");
      const name = tokenName.trim() || savedToken.name || "";
      const symbol = (tokenSymbol.trim() || savedToken.symbol || "").toUpperCase();
      const description = tokenDescription.trim() || savedToken.description || "";

      if (!name || !symbol || !description) {
        setAccountMessage("Complete the token name, symbol and description.");
        return;
      }
      if (!savedToken.logoPath && (!tokenLogo || !tokenLogo.type.startsWith("image/") || tokenLogo.size > 5 * 1024 * 1024)) {
        setAccountMessage("Upload a valid token logo (PNG, JPG, WEBP or GIF, maximum 5 MB).");
        return;
      }

      setTokenUploadLoading(true);
      let uploadedLogoPath = null;
      try {
        let logoPath = savedToken.logoPath || null;
        if (tokenLogo) {
          const safeFileName = tokenLogo.name.toLowerCase().replace(/[^a-z0-9.-]/g, "-");
          uploadedLogoPath = `${authUser.id}/token-logos/${Date.now()}-${safeFileName}`;
          const { error: uploadError } = await supabase.storage
            .from("concept-images")
            .upload(uploadedLogoPath, tokenLogo, {
              contentType: tokenLogo.type,
              upsert: false,
            });
          if (uploadError) throw uploadError;
          logoPath = uploadedLogoPath;
        }

        const details = {
          ...savedToken,
          name,
          symbol,
          description,
          logoPath,
          developerEmail: developerAccount?.email,
          network: "Devnet",
          identitySavedAt: new Date().toISOString(),
        };
        const saved = await updateApplication(application.id, {
          tokenDetails: details,
          status: "Token identity ready",
        });
        if (!saved) {
          if (uploadedLogoPath) await supabase.storage.from("concept-images").remove([uploadedLogoPath]);
          return;
        }
        setTokenLogo(null);
        setAccountMessage("Token identity saved. Your Devnet mint creation step is now available.");
      } catch (error) {
        if (uploadedLogoPath) await supabase.storage.from("concept-images").remove([uploadedLogoPath]);
        setAccountMessage(`Token identity could not be saved: ${error.message || "Unknown error"}`);
      } finally {
        setTokenUploadLoading(false);
      }
    };

    const handleCreateDevnetToken = async () => {
      if (!mintStage) return;
      setTokenMintLoading(true);
      setTokenMintMessage("");
      try {
        const wallet = await connectWallet();
        setConnectedWallet(wallet);
        const result = await createDevnetToken({
          expectedOwner: wallet.publicKey,
          supply: tokenSupply,
          decimals: Number(tokenDecimals),
        });
        const savedDetails = {
          ...savedToken,
          developerWalletAddress: result.developerWalletAddress,
          mintAddress: result.mintAddress,
          mintTransaction: result.signature,
          tokenAccountAddress: result.tokenAccountAddress,
          totalSupply: result.totalSupply,
          decimals: result.decimals,
          network: "Devnet",
          mintCreatedAt: new Date().toISOString(),
        };
        const saved = await updateApplication(application.id, {
          tokenDetails: savedDetails,
          status: "Token mint created",
        });
        if (!saved) {
          setTokenMintMessage(
            `The mint was created on Devnet, but FORJAR could not save its record. Do not create another mint yet. Keep these details for recovery: Mint ${result.mintAddress}; transaction ${result.signature}.`
          );
          return;
        }
        setTokenMintMessage("Devnet token mint created and saved. Continue below to create the liquidity pool.");
      } catch (error) {
        setTokenMintMessage(error?.message || "Token creation failed. No successful creation was confirmed.");
      } finally {
        setTokenMintLoading(false);
      }
    };

    // Recover the pool that has ALREADY been confirmed on Devnet.
    // This handler only writes the known on-chain evidence to Supabase;
    // it never calls Meteora or submits another blockchain transaction.
    const handleRecoverConfirmedPool = async () => {
      setPoolCreationMessage("");
      setAccountMessage("");

      if (!application?.id || !savedToken?.mintAddress) {
        setPoolCreationMessage(
          "Recovery cannot continue because FORJAR cannot identify the original application or saved mint. No new pool will be created."
        );
        return;
      }

      const recoveredDetails = {
        ...savedToken,
        dexName: "Meteora DAMM v2",
        poolAddress: "A8y7nYjtgMbVLrBAu6Lumkprr3nLqsoKKHtK1xCLC3Zg",
        poolTransaction: "48kUgrgarvdGg3qRK4S1SAgmJrZExYpMLnuZpuqZmSSWAj5rXZjCM84rQcBWeK4P6p6rmXGrWif1Y8vjuuv95hvX",
        liquiditySolAmount: "1",
        liquidityTokenAmount: "1000000000",
        liquiditySubmittedAt: new Date().toISOString(),
        network: "Devnet",
        poolRecoveryStatus: "Existing confirmed pool — recovered without creating another pool",
      };

      setPoolCreationLoading(true);
      try {
        const saved = await updateApplication(application.id, {
          tokenDetails: recoveredDetails,
          status: "Token creation submitted",
        });

        if (!saved) {
          setPoolCreationMessage(
            "The existing pool was NOT resubmitted. Supabase still refused the database update. Check the database error shown below; the on-chain pool remains intact."
          );
          return;
        }

        setPoolAddress(recoveredDetails.poolAddress);
        setPoolTransaction(recoveredDetails.poolTransaction);
        setPoolCreationMessage(
          "Existing Meteora Devnet pool details recovered and saved to the original application. No new pool was created. Your launch is waiting for final admin review."
        );
        setCurrentPage("developerRoom");
      } catch (error) {
        setPoolCreationMessage(
          `Recovery save failed. No blockchain transaction was sent. Supabase error: ${error?.message || "Unknown error"}`
        );
      } finally {
        setPoolCreationLoading(false);
      }
    };

    // Inspect the already-created DAMM v2 pool. This is read-only and
    // does not create a pool, mint tokens, transfer SOL or request signing.
    const handleInspectExistingPool = async () => {
      setPoolInspectionLoading(true);
      setPoolInspectionMessage("");
      setPoolInspectionResult(null);

      try {
        const wallet = await connectWallet();
        setConnectedWallet(wallet);

        const result = await inspectExistingMeteoraDevnetPool({
          expectedOwner: savedToken.developerWalletAddress,
          tokenMint: savedToken.mintAddress,
          poolAddress: "A8y7nYjtgMbVLrBAu6Lumkprr3nLqsoKKHtK1xCLC3Zg",
        });

        setPoolInspectionResult(result);
        setPoolInspectionMessage(
          "Read-only inspection completed. No blockchain transaction was sent."
        );
      } catch (error) {
        setPoolInspectionMessage(
          error?.message || "Could not inspect the existing Devnet pool."
        );
      } finally {
        setPoolInspectionLoading(false);
      }
    };

    if (!application || !paymentConfirmed || (!identityStage && !mintStage && !liquidityStage)) {
      return (
        <main style={pageStyle}>
          <section style={{ ...panelStyle, maxWidth: "650px", margin: "60px auto", textAlign: "center" }}>
            <h2 style={{ color: "#DDAAFF" }}>LAUNCH WORKSPACE NOT AVAILABLE</h2>
            <p style={{ color: "#C9ACD8", marginTop: "12px", lineHeight: "1.7" }}>
              This workspace unlocks after your Devnet platform-fee transfer has been confirmed.
            </p>
            <button style={backButtonStyle} onClick={() => setCurrentPage("developerRoom")}>RETURN TO LAUNCH ROOM</button>
          </section>
        </main>
      );
    }

    return (
      <main style={pageStyle}>
        <div style={{ maxWidth: "780px", margin: "0 auto" }}>
          <button style={backButtonStyle} onClick={() => setCurrentPage("developerRoom")}>← BACK TO LAUNCH ROOM</button>
          <header style={headingStyle}>
            <img src="/images/forjar.png" alt="FORJAR" style={logoStyle} />
            <h1 style={{ fontSize: "clamp(30px, 6vw, 50px)", letterSpacing: "3px", fontWeight: "900" }}>DEVNET LAUNCH WORKSPACE</h1>
            <p style={{ color: "#DDB5F0", marginTop: "15px", lineHeight: "1.7" }}>
              Project: <strong>{application.projectName}</strong>
            </p>
          </header>

          <section style={panelStyle}>
            <div style={{ padding: "16px", borderRadius: "10px", background: "#21002F", border: "1px solid #70418A" }}>
              <strong style={{ color: "#DDAAFF" }}>DEVNET TEST ONLY</strong>
              <p style={{ color: "#C9ACD8", marginTop: "8px", lineHeight: "1.7", fontSize: "14px" }}>
                Devnet SOL and tokens have no monetary value. FORJAR creates the SPL mint in this workspace. Pool creation is integrated with Meteora DAMM v2 for Devnet testing. The existing SPL mint is used; no second token is created.
              </p>
            </div>

            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "20px" }}>
              <span style={{ padding: "8px 12px", borderRadius: "20px", background: identityStage ? "#4A1764" : "#173B2C", color: "white", fontSize: "12px" }}>1. TOKEN IDENTITY</span>
              <span style={{ padding: "8px 12px", borderRadius: "20px", background: mintStage ? "#4A1764" : hasMint ? "#173B2C" : "#2A1732", color: "white", fontSize: "12px" }}>2. DEVNET MINT</span>
              <span style={{ padding: "8px 12px", borderRadius: "20px", background: liquidityStage ? "#4A1764" : "#2A1732", color: "white", fontSize: "12px" }}>3. LIQUIDITY POOL</span>
            </div>

            {identityStage && (
              <form onSubmit={handleIdentitySubmit}>
                <h2 style={{ color: "#DDAAFF", marginTop: "26px" }}>TOKEN IDENTITY</h2>
                <label style={labelStyle}>TOKEN NAME
                  <input style={inputStyle} value={tokenName || savedToken.name || ""} onChange={(e) => setTokenName(e.target.value)} maxLength={40} required placeholder="Token name" />
                </label>
                <label style={labelStyle}>TOKEN SYMBOL
                  <input style={inputStyle} value={tokenSymbol || savedToken.symbol || ""} onChange={(e) => setTokenSymbol(e.target.value.replace(/[^a-zA-Z0-9]/g, "").slice(0, 10))} maxLength={10} required placeholder="e.g. DAMN" />
                </label>
                <label style={labelStyle}>TOKEN LOGO
                  <input style={inputStyle} type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => setTokenLogo(e.target.files?.[0] || null)} />
                </label>
                {(tokenLogoPreview || savedToken.logoPath) && (
                  <img src={tokenLogoPreview || getConceptImageUrl(savedToken.logoPath)} alt="Token logo preview"
                    style={{ width: "130px", height: "130px", objectFit: "contain", display: "block", margin: "16px auto", borderRadius: "12px", background: "#160020" }} />
                )}
                <label style={labelStyle}>TOKEN DESCRIPTION
                  <textarea style={{ ...inputStyle, minHeight: "110px", resize: "vertical" }} value={tokenDescription || savedToken.description || ""} onChange={(e) => setTokenDescription(e.target.value)} maxLength={500} required placeholder="Describe your token." />
                </label>
                <p style={{ color: "#A98BB7", fontSize: "13px", marginTop: "14px", lineHeight: "1.6" }}>
                  Save the identity, then create the Devnet mint. There is no separate token-identity admin review; final review follows the mint and liquidity submission.
                </p>
                {accountMessage && <p style={{ color: "#FFB4C2", marginTop: "18px", lineHeight: "1.7" }}>{accountMessage}</p>}
                <button type="submit" disabled={tokenUploadLoading} style={{ ...primaryButtonStyle, opacity: tokenUploadLoading ? 0.65 : 1 }}>
                  {tokenUploadLoading ? "SAVING TOKEN IDENTITY..." : "SAVE IDENTITY & CONTINUE"}
                </button>
              </form>
            )}

            {mintStage && (
              <div>
                <h2 style={{ color: "#DDAAFF", marginTop: "26px" }}>CREATE DEVNET TOKEN MINT</h2>
                {savedToken.logoPath && (
                  <img src={getConceptImageUrl(savedToken.logoPath)} alt={`${savedToken.name} token logo`}
                    style={{ width: "120px", height: "120px", objectFit: "contain", display: "block", margin: "18px auto", borderRadius: "12px", background: "#160020" }} />
                )}
                <h3 style={{ color: "#E7C9F5", marginTop: "14px" }}>{savedToken.name} ({savedToken.symbol})</h3>
                <p style={{ color: "#C9ACD8", marginTop: "8px", lineHeight: "1.7" }}>{savedToken.description}</p>
                <label style={labelStyle}>INITIAL TOKEN SUPPLY
                  <input style={inputStyle} type="number" min="1" step="1" value={tokenSupply} onChange={(e) => setTokenSupply(e.target.value)} />
                </label>
                <label style={labelStyle}>DECIMAL PLACES
                  <input style={inputStyle} type="number" min="0" max="9" step="1" value={tokenDecimals} onChange={(e) => setTokenDecimals(e.target.value)} />
                </label>
                <p style={{ color: "#A98BB7", marginTop: "12px", lineHeight: "1.6", fontSize: "13px" }}>
                  The full initial supply is minted to the connected developer wallet. Name, symbol and logo are currently FORJAR application metadata; this mint function does not yet attach Metaplex on-chain metadata.
                </p>
                {tokenMintMessage && <p style={{ color: tokenMintMessage.startsWith("Devnet token mint created") ? "#75E0AE" : "#FFB4C2", marginTop: "18px", lineHeight: "1.7", overflowWrap: "anywhere" }}>{tokenMintMessage}</p>}
                <button type="button" disabled={tokenMintLoading} style={{ ...primaryButtonStyle, opacity: tokenMintLoading ? 0.65 : 1 }} onClick={handleCreateDevnetToken}>
                  {tokenMintLoading ? "WAITING FOR PHANTOM / CONFIRMING..." : "CREATE TOKEN WITH PHANTOM"}
                </button>
              </div>
            )}

            {liquidityStage && (
              <div>
                <h2 style={{ color: "#DDAAFF", marginTop: "26px" }}>CREATE METEORA DEVNET LIQUIDITY POOL</h2>
                <p style={{ color: "#75E0AE", marginTop: "12px", fontWeight: "bold" }}>
                  Your existing SPL mint is saved. FORJAR will use this mint; it will not create another token.
                </p>
                <p style={{ color: "#C9ACD8", marginTop: "10px", overflowWrap: "anywhere" }}>
                  Developer wallet: {savedToken.developerWalletAddress}
                </p>
                <p style={{ color: "#C9ACD8", marginTop: "8px", overflowWrap: "anywhere" }}>
                  Existing token mint: {savedToken.mintAddress}
                </p>
                <p style={{ color: "#C9ACD8", marginTop: "8px", overflowWrap: "anywhere" }}>
                  Mint transaction: {savedToken.mintTransaction}
                </p>
                <a
                  href={`https://explorer.solana.com/address/${savedToken.mintAddress}?cluster=devnet`}
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: "#DDAAFF", display: "inline-block", marginTop: "10px" }}
                >
                  View existing mint on Solana Explorer
                </a>

                <div style={{ marginTop: "24px", padding: "16px", borderRadius: "10px", background: "#21002F", border: "1px solid #70418A" }}>
                  <strong style={{ color: "#DDAAFF" }}>DEVNET TEST ONLY</strong>
                  <p style={{ color: "#C9ACD8", marginTop: "8px", lineHeight: "1.7", fontSize: "14px" }}>
                    Devnet SOL and tokens have no monetary value. This creates a test pool and initial liquidity on Devnet only. It does not create a mainnet pool or make this token available for real-money trading.
                  </p>
                </div>

                <div style={{ marginTop: "24px", padding: "16px", borderRadius: "10px", background: "#21002F", border: "1px solid #A85BD0" }}>
                  <strong style={{ color: "#DDAAFF" }}>EXISTING POOL — INSPECTION ONLY</strong>
                  <p style={{ color: "#C9ACD8", marginTop: "8px", lineHeight: "1.7", fontSize: "14px", overflowWrap: "anywhere" }}>
                    FORJAR will inspect the already-confirmed DAMM v2 pool, check the mint and look for the developer wallet's existing position. This step cannot create another pool or move Devnet SOL.
                  </p>
                  <p style={{ color: "#C9ACD8", marginTop: "10px", fontSize: "13px", overflowWrap: "anywhere" }}>
                    Existing pool: A8y7nYjtgMbVLrBAu6Lumkprr3nLqsoKKHtK1xCLC3Zg
                  </p>
                </div>

                {poolCreationMessage && (
                  <p style={{
                    color: poolCreationMessage.startsWith("Meteora Devnet pool created") ? "#75E0AE" : "#FFB4C2",
                    marginTop: "18px",
                    lineHeight: "1.7",
                    overflowWrap: "anywhere"
                  }}>
                    {poolCreationMessage}
                  </p>
                )}

                {accountMessage && (
                  <p style={{ color: "#FFB4C2", marginTop: "14px", lineHeight: "1.7", overflowWrap: "anywhere" }}>
                    Database diagnostic: {accountMessage}
                  </p>
                )}

                <button
                  type="button"
                  disabled={poolCreationLoading}
                  style={{ ...primaryButtonStyle, background: "linear-gradient(90deg, #176B48, #26966B)", opacity: poolCreationLoading ? 0.65 : 1 }}
                  onClick={handleRecoverConfirmedPool}
                >
                  {poolCreationLoading ? "SAVING EXISTING POOL RECORD..." : "RECOVER EXISTING CONFIRMED POOL RECORD"}
                </button>

                <p style={{ color: "#A98BB7", fontSize: "12px", marginTop: "8px", lineHeight: "1.6" }}>
                  Recovery only saves the already-confirmed pool address and transaction to Supabase. It does not create another pool or send a wallet transaction.
                </p>

                <button
                  type="button"
                  disabled={poolInspectionLoading || !savedToken.developerWalletAddress || !savedToken.mintAddress}
                  style={{ ...primaryButtonStyle, background: "linear-gradient(90deg, #176B48, #26966B)", opacity: poolInspectionLoading ? 0.65 : 1 }}
                  onClick={handleInspectExistingPool}
                >
                  {poolInspectionLoading ? "INSPECTING EXISTING DEVNET POOL..." : "INSPECT EXISTING METEORA POOL (READ ONLY)"}
                </button>

                {poolInspectionMessage && (
                  <p style={{ color: poolInspectionResult ? "#75E0AE" : "#FFB4C2", marginTop: "16px", lineHeight: "1.7", overflowWrap: "anywhere" }}>
                    {poolInspectionMessage}
                  </p>
                )}

                {poolInspectionResult && (
                  <pre style={{ marginTop: "14px", padding: "16px", borderRadius: "9px", background: "#100018", border: "1px solid #70418A", color: "#E7C9F5", whiteSpace: "pre-wrap", overflowWrap: "anywhere", fontSize: "12px", lineHeight: "1.6" }}>
                    {JSON.stringify(poolInspectionResult, null, 2)}
                  </pre>
                )}

                <p style={{ color: "#A98BB7", fontSize: "12px", marginTop: "14px", lineHeight: "1.6" }}>
                  No create-pool action is available in this screen while we verify the existing pool and position. Do not submit another pool transaction.
                </p>
              </div>
            )}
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
                "ON-CHAIN LAUNCHES AWAITING REVIEW",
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

          {paymentMessage && (
            <p style={{ ...panelStyle, color: "#DDAAFF", lineHeight: "1.7" }}>{paymentMessage}</p>
          )}

          <section style={panelStyle}>
            <h2 style={{ color: "#DDAAFF", fontSize: "22px" }}>
              EXISTING DAMN (DMN) DEVNET AUDIT
            </h2>
            <p style={{ color: "#C9ACD8", marginTop: "12px", lineHeight: "1.7" }}>
              Switch Phantom to the developer wallet that created DMN before running this check.
              It inspects the existing token mint, authority status, Meteora DAMM v2 pool, vault
              balances and position. This is read-only: it will not create another token or pool,
              add liquidity, revoke authorities or request a transaction signature.
            </p>
            <p style={{ color: "#A98BB7", fontSize: "12px", marginTop: "12px", overflowWrap: "anywhere" }}>
              Mint: 5R7Kk9it8E9SDqmyWt3mueBVrPdmku4rSKFaKsu3HPFG
            </p>
            <p style={{ color: "#A98BB7", fontSize: "12px", marginTop: "6px", overflowWrap: "anywhere" }}>
              Pool: A8y7nYjtgMbVLrBAu6Lumkprr3nLqsoKKHtK1xCLC3Zg
            </p>
            <button
              type="button"
              disabled={adminAuditLoading}
              style={{
                ...primaryButtonStyle,
                background: "linear-gradient(90deg, #176B48, #26966B)",
                opacity: adminAuditLoading ? 0.65 : 1,
              }}
              onClick={handleAdminAuditExistingDamn}
            >
              {adminAuditLoading ? "INSPECTING DEVNET..." : "RUN READ-ONLY DMN AUDIT"}
            </button>
            {adminAuditMessage && (
              <p
                style={{
                  color: adminAuditResult ? "#75E0AE" : "#FFB4C2",
                  marginTop: "16px",
                  lineHeight: "1.7",
                  overflowWrap: "anywhere",
                }}
              >
                {adminAuditMessage}
              </p>
            )}
            {adminAuditResult && (
              <pre
                style={{
                  marginTop: "14px",
                  padding: "16px",
                  borderRadius: "9px",
                  background: "#100018",
                  border: "1px solid #70418A",
                  color: "#E7C9F5",
                  whiteSpace: "pre-wrap",
                  overflowWrap: "anywhere",
                  fontSize: "12px",
                  lineHeight: "1.6",
                }}
              >
                {JSON.stringify(adminAuditResult, null, 2)}
              </pre>
            )}
          </section>

          <section style={panelStyle}>
            <h2 style={{ color: "#DDAAFF", fontSize: "22px" }}>
              DMN ON-CHAIN TOKEN METADATA
            </h2>
            <p style={{ color: "#C9ACD8", marginTop: "12px", lineHeight: "1.7" }}>
              This section works only with the existing Damn (DMN) Devnet mint. It does not mint tokens,
              change the supply, touch the Meteora pool or revoke authorities. First inspect the metadata
              account, then upload the JSON, and only then decide whether to submit the separate metadata
              transaction in Phantom.
            </p>
            <button
              type="button"
              disabled={damnMetadataLoading}
              style={{ ...primaryButtonStyle, background: "linear-gradient(90deg, #176B48, #26966B)", opacity: damnMetadataLoading ? 0.65 : 1 }}
              onClick={handleInspectDamnMetadata}
            >
              {damnMetadataLoading ? "CHECKING METADATA..." : "INSPECT DMN METADATA (READ ONLY)"}
            </button>
            <button
              type="button"
              disabled={damnMetadataUploadLoading || Boolean(damnMetadataResult?.exists)}
              style={{ ...primaryButtonStyle, opacity: damnMetadataUploadLoading || damnMetadataResult?.exists ? 0.55 : 1 }}
              onClick={handleUploadDamnMetadataJson}
            >
              {damnMetadataUploadLoading ? "UPLOADING JSON..." : "UPLOAD DMN METADATA JSON TO SUPABASE"}
            </button>
            {damnMetadataUri && (
              <div style={{ marginTop: "14px", padding: "14px", borderRadius: "9px", background: "#160020", border: "1px solid #70418A" }}>
                <p style={{ color: "#DDAAFF", fontWeight: "bold" }}>METADATA JSON URI</p>
                <p style={{ color: "#C9ACD8", marginTop: "8px", overflowWrap: "anywhere", fontSize: "13px" }}>{damnMetadataUri}</p>
              </div>
            )}
            <button
              type="button"
              disabled={!damnMetadataUri || damnMetadataCreateLoading || Boolean(damnMetadataResult?.exists)}
              style={{ ...primaryButtonStyle, background: "linear-gradient(90deg, #8A5A12, #C18A2E)", opacity: !damnMetadataUri || damnMetadataCreateLoading || damnMetadataResult?.exists ? 0.55 : 1 }}
              onClick={handleCreateDamnMetadata}
            >
              {damnMetadataCreateLoading ? "WAITING FOR PHANTOM / VERIFYING..." : "CREATE DMN METADATA ON DEVNET"}
            </button>
            <p style={{ color: "#FFCF8A", fontSize: "12px", lineHeight: "1.7", marginTop: "12px" }}>
              The final button requests a Phantom signature for a Devnet metadata-account transaction and uses a small amount of Devnet SOL for network fees and account rent. Review the transaction details carefully. Do not use a mainnet wallet.
            </p>
            {damnMetadataMessage && (
              <p style={{ color: damnMetadataResult?.exists || damnMetadataResult?.success ? "#75E0AE" : "#FFB4C2", marginTop: "16px", lineHeight: "1.7", overflowWrap: "anywhere" }}>
                {damnMetadataMessage}
              </p>
            )}
            {damnMetadataResult && (
              <pre style={{ marginTop: "14px", padding: "16px", borderRadius: "9px", background: "#100018", border: "1px solid #70418A", color: "#E7C9F5", whiteSpace: "pre-wrap", overflowWrap: "anywhere", fontSize: "12px", lineHeight: "1.6" }}>
                {JSON.stringify(damnMetadataResult, null, 2)}
              </pre>
            )}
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

              const isTokenPending = false; // Identity is saved in the workspace; final review follows mint and pool evidence.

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
                    {application.conceptImagePath && (
                      <div style={{ marginBottom: "22px" }}>
                        <p style={{ color: "#DDAAFF", fontWeight: "bold", marginBottom: "10px" }}>SUBMITTED MEME IMAGE</p>
                        <img
                          src={getConceptImageUrl(application.conceptImagePath)}
                          alt={`${application.projectName} submitted concept`}
                          style={{ width: "100%", maxWidth: "620px", maxHeight: "420px", objectFit: "contain", display: "block", borderRadius: "10px", border: "1px solid #70418A", background: "#100018" }}
                        />
                      </div>
                    )}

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
                            "Platform fee required"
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
                        {application.paymentAmountSol ?? PLATFORM_FEE_SOL} SOL
                      </h2>

                      <p
                        style={{
                          color: "#C9ACD8",
                          marginTop: "6px",
                        }}
                      >
                        Devnet test transfer · no monetary value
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
                          FORJAR admin Devnet wallet.
                        </p>

                        <p
                          style={{
                            color: "#A98BB7",
                            fontSize: "12px",
                            marginTop: "12px",
                          }}
                        >
                          PAYMENT SUBMITTED:{" "}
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
                        A real Devnet transfer was submitted. Admin confirmation must re-check its signature, sender, recipient, amount and network on-chain.
                      </p>

                      <div style={{ marginTop: "16px", padding: "14px", background: "#160020", borderRadius: "8px" }}>
                        <p style={{ color: "#DDAAFF", fontWeight: "bold" }}>ON-CHAIN PAYMENT RECORD</p>
                        <p style={{ color: "#C9ACD8", marginTop: "8px", overflowWrap: "anywhere", fontSize: "13px" }}>Signature: {application.paymentTxSignature || "Missing"}</p>
                        <p style={{ color: "#C9ACD8", marginTop: "8px", overflowWrap: "anywhere", fontSize: "13px" }}>Sender: {application.paymentSenderWallet || "Missing"}</p>
                        <p style={{ color: "#C9ACD8", marginTop: "8px", overflowWrap: "anywhere", fontSize: "13px" }}>Recipient: {application.paymentRecipientWallet || "Missing"}</p>
                        <p style={{ color: "#C9ACD8", marginTop: "8px", fontSize: "13px" }}>Network: {application.paymentNetwork || "Unknown"}</p>
                        {application.paymentTxSignature && <a href={`https://explorer.solana.com/tx/${application.paymentTxSignature}?cluster=devnet`} target="_blank" rel="noreferrer" style={{ color: "#DDAAFF", display: "inline-block", marginTop: "12px" }}>VIEW DEVNET TRANSACTION</a>}
                      </div>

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
                          disabled={paymentVerificationLoading}
                          onClick={() => handleConfirmPlatformFee(application)}
                        >
                          {paymentVerificationLoading ? "VERIFYING ON-CHAIN..." : "VERIFY & CONFIRM PAYMENT"}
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
                        Verified on-chain:{" "}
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
                        TOKEN IDENTITY & MINT DETAILS
                      </p>

                      {application.tokenDetails.logoPath && (
                        <img
                          src={getConceptImageUrl(application.tokenDetails.logoPath)}
                          alt={`${application.tokenDetails.name} token logo`}
                          style={{ width: "130px", height: "130px", objectFit: "contain", display: "block", margin: "18px auto", borderRadius: "14px", background: "#160020", padding: "8px" }}
                        />
                      )}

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

                      <p style={{ color: "#A98BB7", fontSize: "12px", marginTop: "8px" }}>
                        TOKEN IDENTITY IS SAVED. FINAL ADMIN REVIEW OCCURS AFTER MINT AND LIQUIDITY EVIDENCE ARE SUBMITTED.
                      </p>
                    </div>
                  )}

                  {application.status === "Token creation submitted" && application.tokenDetails && (
                    <div style={{ marginTop: "25px", padding: "22px", borderRadius: "12px", background: "#21002F", border: "1px solid #A85BD0" }}>
                      <p style={{ color: "#DDAAFF", fontSize: "12px", fontWeight: "bold", letterSpacing: "1px" }}>ON-CHAIN TOKEN & LIQUIDITY REVIEW</p>
                      <p style={{ color: "#E7C9F5", marginTop: "14px", overflowWrap: "anywhere" }}>Developer wallet: {application.tokenDetails.developerWalletAddress}</p>
                      <p style={{ color: "#E7C9F5", marginTop: "10px", overflowWrap: "anywhere" }}>Token mint: {application.tokenDetails.mintAddress}</p>
                      <p style={{ color: "#C9ACD8", marginTop: "8px", overflowWrap: "anywhere" }}>Mint transaction: <a href={`https://explorer.solana.com/tx/${application.tokenDetails.mintTransaction}?cluster=devnet`} target="_blank" rel="noreferrer" style={{ color: "#DDAAFF" }}>{application.tokenDetails.mintTransaction}</a></p>
                      <p style={{ color: "#E7C9F5", marginTop: "10px" }}>DEX / pool platform: {application.tokenDetails.dexName}</p>
                      <p style={{ color: "#E7C9F5", marginTop: "8px", overflowWrap: "anywhere" }}>Pool address: {application.tokenDetails.poolAddress}</p>
                      <p style={{ color: "#C9ACD8", marginTop: "8px", overflowWrap: "anywhere" }}>Pool transaction: <a href={`https://explorer.solana.com/tx/${application.tokenDetails.poolTransaction}?cluster=devnet`} target="_blank" rel="noreferrer" style={{ color: "#DDAAFF" }}>{application.tokenDetails.poolTransaction}</a></p>
                      <p style={{ color: "#C9ACD8", marginTop: "8px" }}>SOL liquidity claimed: {application.tokenDetails.liquiditySolAmount} Devnet SOL</p>
                      <p style={{ color: "#C9ACD8", marginTop: "8px" }}>Token liquidity claimed: {application.tokenDetails.liquidityTokenAmount}</p>
                      <p style={{ color: "#FFCF8A", marginTop: "14px", lineHeight: "1.7", fontSize: "13px" }}>MANUAL CHECK REQUIRED: open both signatures on Solana Explorer with the Devnet cluster selected. Confirm the mint, pool, token pair and deposited amounts before approving. Form submission is not automatic on-chain verification.</p>
                      <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginTop: "18px" }}>
                        <button style={{ ...primaryButtonStyle, flex: "1 1 180px", marginTop: 0, background: "linear-gradient(90deg, #087A50, #22B879)" }} onClick={() => updateApplicationStatus(application.id, "Token creation approved")}>VERIFY & APPROVE LAUNCH</button>
                        <button style={{ ...backButtonStyle, flex: "1 1 180px", borderColor: "#D96A86", color: "#FFB4C2" }} onClick={() => updateApplicationStatus(application.id, "Token creation rejected")}>REJECT / REQUEST CORRECTION</button>
                      </div>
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
                        {application.status === "Rejected"
                          ? "This concept has been rejected."
                          : application.status === "Platform fee required"
                            ? "This concept has been approved. The developer must complete the Devnet platform-fee test transfer next."
                            : application.status === "Approved"
                              ? "This concept has been approved. The developer can now submit token details."
                              : `Current status: ${application.status}.`}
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