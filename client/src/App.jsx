import { Navigate, Route, Routes, Link, NavLink, useNavigate } from "react-router-dom";
import { Activity, ArrowRight, CalendarDays, Check, HeartPulse, Menu, Search, ShieldCheck, Sparkles, Stethoscope, X } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "./context/AuthContext.jsx";
import api from "./services/api.js";

const specialties = [
  { icon: HeartPulse, title: "Heart & circulation", name: "Cardiology", color: "coral" },
  { icon: Activity, title: "Brain & nerves", name: "Neurology", color: "lavender" },
  { icon: Sparkles, title: "Skin & hair", name: "Dermatology", color: "mint" },
  { icon: Stethoscope, title: "Everyday health", name: "General Medicine", color: "blue" }
];

function Header() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  async function handleLogout() {
    try {
      await logout();
      toast.success("You’re signed out.");
      navigate("/");
    } catch {
      toast.error("Could not sign out. Please try again.");
    }
  }
  return <header className="topbar">
    <Link to="/" className="brand"><span className="brand-mark"><HeartPulse size={19} /></span>Arogyam<span className="brand-x">X</span></Link>
    <button className="mobile-menu" onClick={() => setOpen(!open)} aria-label="Toggle navigation">{open ? <X /> : <Menu />}</button>
    <nav className={open ? "nav-links nav-open" : "nav-links"}>
      <NavLink to="/doctors">Find a doctor</NavLink>
      <NavLink to="/recommend">Symptom guide</NavLink>
      {user ? <>
        <NavLink to="/dashboard">My care</NavLink>
        <button className="button button-outline button-small" onClick={handleLogout}>Sign out</button>
      </> : <>
        <NavLink to="/login">Log in</NavLink>
        <Link to="/register" className="button button-primary button-small">Get started <ArrowRight size={15} /></Link>
      </>}
    </nav>
  </header>;
}

function Layout({ children }) {
  return <><Header />{children}<footer className="footer"><div className="footer-inner">
    <Link to="/" className="brand"><span className="brand-mark"><HeartPulse size={18} /></span>Arogyam<span className="brand-x">X</span></Link>
    <span>Thoughtful care starts with the right conversation.</span>
    <span className="footer-note"><ShieldCheck size={15} /> Your health information deserves care.</span>
  </div></footer></>;
}

function Home() {
  const navigate = useNavigate();
  return <main>
    <section className="hero">
      <div className="hero-copy">
        <div className="eyebrow"><span className="eyebrow-dot" /> A more thoughtful way to find care</div>
        <h1>Care that starts<br />with <em>being heard.</em></h1>
        <p className="hero-text">Tell us what’s on your mind. Discover verified doctors who can help you take the next step with confidence.</p>
        <div className="hero-actions">
          <button className="button button-primary button-large" onClick={() => navigate("/recommend")}>Find the right doctor <ArrowRight size={17} /></button>
          <button className="button button-soft button-large" onClick={() => navigate("/doctors")}><Search size={17} /> Browse doctors</button>
        </div>
        <div className="trust-row"><span><Check size={15} /> Verified clinicians</span><span><Check size={15} /> Your choice, always</span></div>
      </div>
      <div className="hero-art">
        <div className="art-glow" />
        <div className="art-circle"><div className="art-person"><div className="person-hair" /><div className="person-face" /><div className="person-neck" /><div className="person-body" /><div className="person-coat" /></div></div>
        <div className="floating-note note-top"><span className="note-icon"><HeartPulse size={16} /></span><span><strong>Care, made personal</strong><small>One step at a time</small></span></div>
        <div className="floating-note note-bottom"><span className="avatar-stack"><i>AM</i><i>RI</i><i>SK</i></span><span><strong>Doctors you can trust</strong><small>Verified professionals</small></span></div>
        <div className="art-sparkle sparkle-one">✳</div><div className="art-sparkle sparkle-two">✦</div>
      </div>
    </section>
    <section className="section-wrap">
      <div className="section-heading"><div><div className="eyebrow">Explore care</div><h2>Start with what you need</h2></div><Link to="/doctors" className="text-link">View all doctors <ArrowRight size={16} /></Link></div>
      <div className="specialty-grid">{specialties.map(({ icon: Icon, title, name, color }) => <button key={name} onClick={() => navigate(`/doctors?specialization=${encodeURIComponent(name)}`)} className={`specialty-card ${color}`}>
        <span className="specialty-icon"><Icon size={20} /></span><span className="specialty-title">{title}</span><span className="specialty-name">{name}</span><ArrowRight className="specialty-arrow" size={17} />
      </button>)}</div>
    </section>
    <section className="how-section"><div className="how-copy"><div className="eyebrow">A simpler first step</div><h2>Care can feel clearer.</h2><p>No need to know the right medical term. Share what you’re experiencing and use our specialty guide to explore registered clinicians.</p><Link to="/recommend" className="text-link">How the guide works <ArrowRight size={16} /></Link></div>
      <div className="steps"><div className="step"><span>01</span><div><h3>Describe what’s going on</h3><p>Use your own words. No medical vocabulary required.</p></div></div><div className="step"><span>02</span><div><h3>Explore relevant specialties</h3><p>See possible areas of care and real, verified doctors.</p></div></div><div className="step"><span>03</span><div><h3>Choose your next step</h3><p>Compare options and request an appointment that fits.</p></div></div></div>
    </section>
    <section className="cta-band"><div><span className="eyebrow eyebrow-light">Care, on your terms</span><h2>A good next step begins here.</h2><p>Explore doctors or start with a simple symptom guide.</p></div><Link to="/doctors" className="button button-white">Meet our doctors <ArrowRight size={17} /></Link></section>
  </main>;
}

function Protected({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="page-loading"><span className="loader" /> Loading your care space…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return children;
}

function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "patient", specialization: "", qualifications: "" });
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  function change(event) { setForm({ ...form, [event.target.name]: event.target.value }); }
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      if (isRegister) {
        await api.post("/auth/register", form);
        toast.success(form.role === "doctor" ? "Profile submitted for verification. You can sign in once approved." : "Your account is ready. Please sign in.");
        navigate(form.role === "doctor" ? "/login" : "/login");
      } else {
        const user = await login({ email: form.email, password: form.password });
        toast.success(`Welcome${user.name ? `, ${user.name.split(" ")[0]}` : ""}.`);
        navigate("/dashboard");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "We couldn’t complete that request. Please try again.");
    } finally { setBusy(false); }
  }
  return <main className="auth-page"><div className="auth-side"><div className="auth-quote"><span className="quote-mark">“</span><h2>Good care begins when someone takes the time to listen.</h2><p>Your health journey, at your pace.</p></div><div className="auth-side-art"><div className="auth-orbit orbit-a" /><div className="auth-orbit orbit-b" /><HeartPulse size={54} strokeWidth={1.2} /></div><div className="auth-side-foot">ArogyamX <span>·</span> A clearer path to care</div></div>
    <div className="auth-main"><div className="auth-form-wrap"><Link to="/" className="auth-back">← Back to home</Link><div className="auth-heading"><div className="eyebrow">{isRegister ? "Join ArogyamX" : "Welcome back"}</div><h1>{isRegister ? "Create your account" : "Sign in to your care space"}</h1><p>{isRegister ? "A few details and you're ready to explore." : "Your next step is right where you left it."}</p></div>
      <form className="form" onSubmit={submit}>
        {isRegister && <><label>Full name<input name="name" autoComplete="name" required minLength={2} maxLength={100} value={form.name} onChange={change} placeholder="Your name" /></label><label>I’m joining as<select name="role" value={form.role} onChange={change}><option value="patient">A patient</option><option value="doctor">A doctor</option></select></label>
          {form.role === "doctor" && <div className="form-row"><label>Specialization<input name="specialization" required value={form.specialization} onChange={change} placeholder="e.g. Cardiology" /></label><label>Qualifications<input name="qualifications" required value={form.qualifications} onChange={change} placeholder="e.g. MBBS, MD" /></label></div>}</>}
        <label>Email address<input name="email" type="email" autoComplete="email" required value={form.email} onChange={change} placeholder="you@example.com" /></label>
        <label>Password<input name="password" type="password" autoComplete={isRegister ? "new-password" : "current-password"} required minLength={isRegister ? 8 : 1} value={form.password} onChange={change} placeholder={isRegister ? "At least 8 characters" : "Your password"} /></label>
        <button className="button button-primary button-full button-large" disabled={busy}>{busy ? "Please wait…" : isRegister ? "Create account" : "Sign in"} <ArrowRight size={17} /></button>
      </form><p className="auth-switch">{isRegister ? "Already have an account?" : "New to ArogyamX?"} <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create an account"}</Link></p>
      {!isRegister && import.meta.env.DEV && <div className="trial-login"><strong>Try a demo dashboard</strong><div>{[
        ["Patient", "patient@arogyamx.local"],
        ["Doctor", "ananya@arogyamx.local"],
        ["Admin", "admin@arogyamx.local"]
      ].map(([label, email]) => <button type="button" className="trial-role" key={email} onClick={() => setForm((current) => ({ ...current, email, password: "DevPass123!" }))}>{label}</button>)}</div><small>Demo password: <code>DevPass123!</code> · Run the seed command first.</small></div>}
      <p className="privacy-hint"><ShieldCheck size={15} /> Your password is encrypted and never shared.</p>
    </div></div></main>;
}

function DoctorsPage() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [specialization, setSpecialization] = useState(new URLSearchParams(window.location.search).get("specialization") || "");
  const [location, setLocation] = useState("");
  const [maxFee, setMaxFee] = useState("");
  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get("/doctors", { params: { search, specialization, location, maxFee } });
      setDoctors(data.doctors);
    } catch (error) { toast.error(error.response?.data?.message || "Doctors could not be loaded."); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);
  return <main className="content-page"><div className="page-intro"><div className="eyebrow">Find your clinician</div><h1>Meet the people behind your care.</h1><p>Explore registered clinicians and find someone whose expertise fits your needs.</p></div>
    <div className="filter-bar"><label><Search size={16} /><input placeholder="Doctor name" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && load()} /></label><label><Stethoscope size={15} /><input placeholder="Specialty" value={specialization} onChange={(e) => setSpecialization(e.target.value)} onKeyDown={(e) => e.key === "Enter" && load()} /></label><label><span className="filter-pin">⌖</span><input placeholder="City or area" value={location} onChange={(e) => setLocation(e.target.value)} onKeyDown={(e) => e.key === "Enter" && load()} /></label><label><span className="filter-rupee">₹</span><input type="number" min="0" placeholder="Max fee" value={maxFee} onChange={(e) => setMaxFee(e.target.value)} /></label><button className="button button-primary" onClick={load}>Search <Search size={15} /></button></div>
    {loading ? <div className="loading-grid">{[1, 2, 3].map((x) => <div className="skeleton" key={x} />)}</div> : doctors.length ? <div className="doctor-grid">{doctors.map((doctor) => <DoctorCard doctor={doctor} key={doctor.id} />)}</div> : <div className="empty-state"><span className="empty-icon"><Stethoscope /></span><h3>No matching doctors yet</h3><p>Try broadening your search, or check back as our verified network grows.</p><button className="button button-soft" onClick={() => { setSearch(""); setSpecialization(""); setLocation(""); setMaxFee(""); setTimeout(load, 0); }}>Clear filters</button></div>}
  </main>;
}

function DoctorCard({ doctor }) {
  return <article className="doctor-card"><div className="doctor-card-top"><div className="doctor-avatar">{doctor.name.split(" ").slice(-1)[0].slice(0, 1)}</div><span className="verified-pill"><ShieldCheck size={13} /> Verified</span></div><h3>{doctor.name}</h3><p className="doctor-specialty">{doctor.specialization}</p><p className="doctor-qualifications">{doctor.qualifications}</p><div className="doctor-meta"><span><strong>{doctor.experience}</strong> yrs experience</span><span><strong>₹{doctor.consultationFee}</strong> consult</span></div><div className="doctor-card-bottom"><span className="doctor-location">⌖ {doctor.location || "Location not listed"}</span><Link className="text-link" to={`/doctors/${doctor.id}`}>View profile <ArrowRight size={15} /></Link></div></article>;
}

function DoctorProfile() {
  const doctorId = window.location.pathname.split("/").pop();
  const [doctor, setDoctor] = useState(null);
  const [date, setDate] = useState("");
  const [schedule, setSchedule] = useState("");
  const [busy, setBusy] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    api.get(`/doctors/${doctorId}`).then(({ data }) => setDoctor(data.doctor)).catch(() => toast.error("Doctor profile could not be loaded."));
  }, [doctorId]);
  const days = doctor?.availability || [];
  function slotsForDate(value) {
    if (!value) return [];
    const selected = new Date(`${value}T12:00:00`);
    const day = selected.toLocaleDateString("en-US", { weekday: "long" });
    const hours = days.find((item) => item.day === day);
    if (!hours) return [];
    const slots = [];
    let cursor = Number(hours.startTime.slice(0, 2)) * 60 + Number(hours.startTime.slice(3));
    const end = Number(hours.endTime.slice(0, 2)) * 60 + Number(hours.endTime.slice(3));
    while (cursor + 30 <= end) {
      const start = `${String(Math.floor(cursor / 60)).padStart(2, "0")}:${String(cursor % 60).padStart(2, "0")}`;
      const finish = cursor + 30;
      slots.push({ start, end: `${String(Math.floor(finish / 60)).padStart(2, "0")}:${String(finish % 60).padStart(2, "0")}` });
      cursor = finish;
    }
    return slots;
  }
  async function book() {
    if (!user) return navigate("/login");
    if (user.role !== "patient") return toast.error("Only patient accounts can request appointments.");
    if (!date || !schedule) return toast.error("Choose a date and time to continue.");
    setBusy(true);
    try {
      await api.post("/appointments", {
        doctorId,
        date,
        startTime: schedule.split("-")[0],
        endTime: schedule.split("-")[1],
        consultationType: "in-person"
      });
      toast.success("Appointment requested successfully.");
      navigate("/dashboard");
    } catch (error) { toast.error(error.response?.data?.message || "Appointment could not be booked."); }
    finally { setBusy(false); }
  }
  if (!doctor) return <div className="page-loading"><span className="loader" /> Loading doctor profile…</div>;
  return <main className="content-page profile-page"><Link to="/doctors" className="back-link">← All doctors</Link><div className="profile-layout"><section className="profile-main"><div className="profile-hero"><div className="profile-avatar">{doctor.name.split(" ").slice(-1)[0][0]}</div><div><span className="verified-pill"><ShieldCheck size={13} /> Verified clinician</span><h1>{doctor.name}</h1><p className="doctor-specialty">{doctor.specialization} <span>·</span> {doctor.qualifications}</p></div></div><div className="profile-stats"><div><strong>{doctor.experience} years</strong><small>Clinical experience</small></div><div><strong>₹{doctor.consultationFee}</strong><small>Consultation fee</small></div><div><strong>{doctor.location || "Not listed"}</strong><small>Location</small></div></div><div className="profile-block"><h2>Areas of expertise</h2><p>{doctor.expertise?.length ? doctor.expertise.join(" · ") : "Details to be added by the clinician."}</p></div><div className="profile-block"><h2>Clinic information</h2><p>{doctor.clinicAddress || doctor.location || "Clinic details will be shared after confirming an appointment."}</p></div></section>
    <aside className="booking-card"><div className="booking-title"><CalendarDays size={19} /><div><h2>Request a visit</h2><p>Choose an available time</p></div></div><label>Date<input type="date" min={new Date().toISOString().slice(0, 10)} value={date} onChange={(e) => { setDate(e.target.value); setSchedule(""); }} /></label><label>Time<select value={schedule} onChange={(e) => setSchedule(e.target.value)} disabled={!date}><option value="">Select a time</option>{slotsForDate(date).map((slot) => <option key={slot.start} value={`${slot.start}-${slot.end}`}>{slot.start} – {slot.end}</option>)}</select></label>{date && !slotsForDate(date).length && <p className="field-note">No listed availability on this day. Choose another date.</p>}<button onClick={book} className="button button-primary button-full" disabled={busy}>{busy ? "Requesting…" : "Request appointment"} <ArrowRight size={16} /></button><p className="booking-disclaimer">Appointment requests are subject to availability confirmation.</p></aside></div></main>;
}

function RecommendationPage() {
  const [description, setDescription] = useState("");
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const { user } = useAuth();
  const navigate = useNavigate();
  async function analyze(event) {
    event.preventDefault();
    if (!user) return navigate("/login");
    if (user.role !== "patient") return toast.error("This guide is available to patient accounts.");
    setLoading(true);
    setResult(null);
    try {
      const { data } = await api.post("/ai/analyze-symptoms", { description, consent });
      setResult(data);
    } catch (error) {
      toast.error(error.response?.data?.message || "We couldn’t process your request.");
    } finally { setLoading(false); }
  }
  return <main className="content-page symptom-page"><div className="symptom-intro"><span className="symptom-icon"><Sparkles size={21} /></span><div className="eyebrow">A gentle starting point</div><h1>Find the right doctor</h1><p>Share what you’re experiencing in your own words. We’ll suggest specialties to explore—not a diagnosis.</p></div>
    <form className="symptom-form" onSubmit={analyze}><label htmlFor="symptom-description">What would you like help with?</label><textarea id="symptom-description" required minLength={10} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="For example: I've had a recurring headache for a few days and sometimes feel dizzy…" /><div className="textarea-footer"><span>{description.length}/2000</span><span>Share only what you’re comfortable sharing</span></div>
      <label className="consent-row"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required /><span>I understand this tool offers non-diagnostic guidance and consent to process this description to suggest relevant specialties and registered doctors.</span></label>
      <button className="button button-primary button-large" disabled={loading || !consent}>{loading ? <><span className="button-spinner" /> Looking for a starting point…</> : <>Explore suitable doctors <ArrowRight size={17} /></>}</button>
    </form>
    {result && <section className={`recommend-results ${result.emergencyFlag ? "urgent-result" : ""}`}>
      {result.emergencyFlag ? <><span className="emergency-icon">!</span><h2>Please seek urgent care</h2><p>{result.safetyMessage}</p></> : <>
        <div className="result-heading"><div><div className="eyebrow">A place to start</div><h2>Specialties to explore</h2></div><span className="result-badge"><Check size={14} /> Based on your words</span></div>
        <p className="result-summary">{result.summary}</p><div className="tag-row">{result.specialties.map((specialty) => <span className="specialty-tag" key={specialty}>{specialty}</span>)}</div>
        {result.doctors.length > 0 ? <><h3 className="results-subheading">Registered doctors you may wish to explore</h3><div className="recommend-doctors">{result.doctors.map((doctor) => <DoctorCard key={doctor.id} doctor={doctor} />)}</div></> : <div className="no-match"><p>No verified doctors matched these specialties yet.</p><Link className="text-link" to="/doctors">Browse all doctors <ArrowRight size={15} /></Link></div>}
        <p className="medical-disclaimer">{result.notice}</p>
      </>}
    </section>}
  </main>;
}

function Dashboard() {
  const { user } = useAuth();
  const destination = user.role === "admin" ? "/dashboard/admin" : user.role === "doctor" ? "/dashboard/doctor" : "/dashboard/patient";
  return <Navigate to={destination} replace />;
}

function PatientDashboard() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    if (user.role === "patient") api.get("/appointments").then(({ data }) => setAppointments(data.appointments)).catch((error) => toast.error(error.response?.data?.message || "Appointments could not be loaded.")).finally(() => setLoading(false));
    else setLoading(false);
  }, [user, refresh]);
  async function cancel(id) {
    try {
      await api.patch(`/appointments/${id}/cancel`);
      toast.success("Appointment cancelled.");
      setRefresh(refresh + 1);
    } catch (error) { toast.error(error.response?.data?.message || "Could not cancel appointment."); }
  }
  return <main className="content-page dashboard-page"><div className="dashboard-welcome"><div><div className="eyebrow">Patient dashboard</div><h1>Good to see you, {user.name.split(" ")[0]}.</h1><p>Keep your care journey moving, one step at a time.</p></div><Link to="/recommend" className="button button-primary"><Sparkles size={16} /> Find a doctor</Link></div>
    <><div className="dashboard-tiles"><Link to="/doctors" className="dashboard-tile"><span className="tile-icon tile-blue"><Search size={18} /></span><span><strong>Find a doctor</strong><small>Browse verified clinicians</small></span><ArrowRight size={16} /></Link><Link to="/recommend" className="dashboard-tile"><span className="tile-icon tile-mint"><Sparkles size={18} /></span><span><strong>Symptom guide</strong><small>Explore specialties to consider</small></span><ArrowRight size={16} /></Link></div>
      <section className="appointments-section"><div className="section-heading"><div><div className="eyebrow">Your schedule</div><h2>Appointments</h2></div><span className="count-pill">{appointments.length} total</span></div>
        {loading ? <div className="skeleton appointment-skeleton" /> : appointments.length ? <div className="appointment-list">{appointments.map((item) => <article className="appointment-row" key={item.id}><span className="appointment-date"><CalendarDays size={18} /></span><div className="appointment-detail"><strong>{item.doctor?.name || "Doctor"}</strong><small>{item.doctor?.specialization} · {new Date(item.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} · {item.startTime}</small></div><span className={`status-pill status-${item.status}`}>{item.status}</span>{["pending", "confirmed"].includes(item.status) && <button className="cancel-button" onClick={() => cancel(item.id)}>Cancel</button>}</article>)}</div> : <div className="empty-state compact-empty"><span className="empty-icon"><CalendarDays /></span><h3>Nothing on your schedule yet</h3><p>When you book a consultation, it’ll show up here.</p><Link className="button button-soft" to="/doctors">Explore doctors</Link></div>}
      </section>
    </>
  </main>;
}

function DoctorDashboard() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    api.get("/appointments/doctor")
      .then(({ data }) => setAppointments(data.appointments))
      .catch((error) => toast.error(error.response?.data?.message || "Appointments could not be loaded."))
      .finally(() => setLoading(false));
  }, [refresh]);
  const pending = appointments.filter((item) => item.status === "pending").length;
  const upcoming = appointments.filter((item) => item.status === "confirmed").length;
  const completed = appointments.filter((item) => item.status === "completed").length;
  async function changeStatus(item, status) {
    let reason;
    if (status === "rejected") {
      reason = window.prompt("Please enter a reason for rejecting this appointment:");
      if (!reason?.trim()) return;
    }
    try {
      await api.patch(`/appointments/${item.id}/status`, { status, reason });
      toast.success(`Appointment ${status}.`);
      setRefresh((value) => value + 1);
    } catch (error) {
      toast.error(error.response?.data?.message || "Appointment could not be updated.");
    }
  }
  return <main className="content-page dashboard-page">
    <div className="dashboard-welcome"><div><div className="eyebrow">Doctor dashboard</div><h1>Welcome, {user.name.split(" ")[0]}.</h1><p>Review and manage your patient appointment requests.</p></div><span className="verified-pill"><ShieldCheck size={14} /> Trial workspace</span></div>
    <div className="metric-grid"><Metric label="Pending requests" value={pending} icon={<CalendarDays size={18} />} /><Metric label="Upcoming visits" value={upcoming} icon={<Activity size={18} />} /><Metric label="Completed visits" value={completed} icon={<Check size={18} />} /></div>
    <section className="appointments-section"><div className="section-heading"><div><div className="eyebrow">Your schedule</div><h2>Patient appointments</h2></div><span className="count-pill">{appointments.length} total</span></div>
      {loading ? <div className="skeleton appointment-skeleton" /> : appointments.length ? <div className="appointment-list">{appointments.map((item) => <article className="appointment-row doctor-appointment-row" key={item.id}><span className="appointment-date"><CalendarDays size={18} /></span><div className="appointment-detail"><strong>{item.patient?.name || "Patient"}</strong><small>{new Date(item.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} · {item.startTime}–{item.endTime}{item.appointmentNotes ? ` · ${item.appointmentNotes}` : ""}</small></div><span className={`status-pill status-${item.status}`}>{item.status}</span><div className="appointment-actions">{item.status === "pending" && <><button className="action-button action-approve" onClick={() => changeStatus(item, "confirmed")}>Accept</button><button className="action-button action-reject" onClick={() => changeStatus(item, "rejected")}>Reject</button></>}{item.status === "confirmed" && <button className="action-button action-approve" onClick={() => changeStatus(item, "completed")}>Complete</button>}</div></article>)}</div> : <div className="empty-state compact-empty"><span className="empty-icon"><CalendarDays /></span><h3>No appointments yet</h3><p>Patient requests will appear here. A sample appointment is included with the trial data.</p></div>}
    </section>
  </main>;
}

function Metric({ label, value, icon }) {
  return <article className="metric-card"><span className="metric-icon">{icon}</span><div><strong>{value}</strong><span>{label}</span></div></article>;
}

function AdminDashboard() {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState(null);
  const [pendingDoctors, setPendingDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    Promise.all([api.get("/admin/dashboard"), api.get("/admin/doctors", { params: { status: "pending" } })])
      .then(([dashboard, doctors]) => {
        setMetrics(dashboard.data.metrics);
        setPendingDoctors(doctors.data.doctors);
      })
      .catch((error) => toast.error(error.response?.data?.message || "Admin dashboard could not be loaded."))
      .finally(() => setLoading(false));
  }, [refresh]);
  async function verifyDoctor(doctor, status) {
    try {
      await api.patch(`/admin/doctors/${doctor.id}/verification`, { status });
      toast.success(`${doctor.name} marked ${status}.`);
      setRefresh((value) => value + 1);
    } catch (error) {
      toast.error(error.response?.data?.message || "Doctor profile could not be updated.");
    }
  }
  return <main className="content-page dashboard-page">
    <div className="dashboard-welcome"><div><div className="eyebrow">Admin dashboard</div><h1>Welcome, {user.name.split(" ")[0]}.</h1><p>Review platform activity and doctor verification requests.</p></div><span className="verified-pill"><ShieldCheck size={14} /> Admin workspace</span></div>
    {loading ? <div className="loading-grid admin-loading">{[1, 2, 3].map((item) => <div className="skeleton" key={item} />)}</div> : <>
      <div className="metric-grid admin-metrics"><Metric label="Patients" value={metrics?.patients ?? 0} icon={<HeartPulse size={18} />} /><Metric label="Doctors" value={metrics?.doctors ?? 0} icon={<Stethoscope size={18} />} /><Metric label="Verified doctors" value={metrics?.verifiedDoctors ?? 0} icon={<ShieldCheck size={18} />} /><Metric label="Pending verification" value={metrics?.pendingDoctors ?? 0} icon={<Activity size={18} />} /><Metric label="Appointments" value={metrics?.appointments ?? 0} icon={<CalendarDays size={18} />} /><Metric label="Completed visits" value={metrics?.completedAppointments ?? 0} icon={<Check size={18} />} /></div>
      <section className="appointments-section"><div className="section-heading"><div><div className="eyebrow">Doctor management</div><h2>Verification requests</h2></div><span className="count-pill">{pendingDoctors.length} pending</span></div>
        <p className="admin-note">Verify a clinician only after checking their credentials independently. Document upload and verification evidence are not included in this trial build.</p>
        {pendingDoctors.length ? <div className="appointment-list">{pendingDoctors.map((doctor) => <article className="appointment-row" key={doctor.id}><span className="appointment-date"><Stethoscope size={18} /></span><div className="appointment-detail"><strong>{doctor.name}</strong><small>{doctor.specialization} · {doctor.qualifications} · {doctor.email}</small></div><div className="appointment-actions"><button className="action-button action-approve" onClick={() => verifyDoctor(doctor, "verified")}>Verify</button><button className="action-button action-reject" onClick={() => verifyDoctor(doctor, "rejected")}>Reject</button></div></article>)}</div> : <div className="empty-state compact-empty"><span className="empty-icon"><ShieldCheck /></span><h3>No pending doctor profiles</h3><p>New doctor registrations will appear here.</p></div>}
      </section>
      </>}
  </main>;
}

function App() {
  const { loading } = useAuth();
  if (loading) return <div className="page-loading"><span className="loader" /> Preparing ArogyamX…</div>;
  return <Layout><Routes>
    <Route path="/" element={<Home />} />
    <Route path="/login" element={<AuthPage mode="login" />} />
    <Route path="/register" element={<AuthPage mode="register" />} />
    <Route path="/doctors" element={<DoctorsPage />} />
    <Route path="/doctors/:id" element={<DoctorProfile />} />
    <Route path="/recommend" element={<RecommendationPage />} />
    <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
    <Route path="/dashboard/patient" element={<Protected roles={["patient"]}><PatientDashboard /></Protected>} />
    <Route path="/dashboard/doctor" element={<Protected roles={["doctor"]}><DoctorDashboard /></Protected>} />
    <Route path="/dashboard/admin" element={<Protected roles={["admin"]}><AdminDashboard /></Protected>} />
    <Route path="*" element={<main className="content-page"><h1>Page not found</h1><Link to="/" className="text-link">Return home <ArrowRight size={15} /></Link></main>} />
  </Routes></Layout>;
}

export default App;
