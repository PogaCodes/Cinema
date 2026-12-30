const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const API = "/api";
const state = {
  language: localStorage.getItem("poga-language") || "lv",
  movies: [],
  categories: [],
  tab: "now_showing",
  genre: "all",
  user: null,
  config: { googleClientId: "" },
  booking: null,
  pendingScreening: null,
  adminTab: "overview"
};

const words = {
  lv: {
    home:"Sākums",movies:"Filmas",now:"Šobrīd rāda",soon:"Drīzumā",signIn:"Pieslēgties",account:"Mans konts",
    heroEyebrow:"TAVS NĀKAMAIS FILMU VAKARS",featured:"IZCELTĀ FILMA",discover:"Atrodi savu nākamo favorītu.",
    heroText:"Izvēlies filmu, savu seansu un vietas. Rezervācija ir bez maksas — vienkārši, ērti un tiešsaistē.",
    explore:"Apskatīt filmas",nowTitle:"Šobrīd kinoteātrī",soonTitle:"Drīzumā Poga Cinema",all:"Visas",search:"Meklēt filmas...",
    noMovies:"Šajā kategorijā filmu vēl nav.",book:"Izvēlēties seansu",details:"Par filmu",duration:"min",age:"Vecums",
    free:"BEZ MAKSAS",freeTicket:"Bezmaksas digitālā biļete",hall:"Zāle",selectTime:"Izvēlies seansu",
    noShows:"Šai filmai vēl nav pievienotu seansu.",chooseSeats:"Izvēlies savas vietas",screen:"EKRĀNS",available:"Brīva",
    occupied:"Aizņemta",selected:"Izvēlēta",selectedSeats:"Izvēlētās vietas",maxSeats:"Vienā rezervācijā var izvēlēties līdz 7 vietām.",
    confirm:"Apstiprināt bezmaksas rezervāciju",booking:"Rezervācija",success:"Rezervācija apstiprināta!",
    ticket:"Tava digitālā biļete",code:"Rezervācijas kods",download:"Lejupielādēt biļeti",close:"Aizvērt",
    cancelRule:"Rezervāciju vari atcelt līdz 1 stundai pirms seansa sākuma.",
    createAccount:"Izveidot kontu",email:"E-pasts",password:"Parole",name:"Vārds",passwordHint:"Vismaz 8 rakstzīmes",
    haveAccount:"Jau ir konts? Pieslēdzies",needAccount:"Nav konta? Reģistrējies",continueGoogle:"Turpināt ar Google",
    googleSetup:"Google pieslēgšanās būs pieejama, kad administrators konfigurēs Google Client ID.",
    signOut:"Izrakstīties",myTickets:"Manas biļetes",noBookings:"Te vēl nav rezervāciju.",
    cancelBooking:"Atcelt rezervāciju",cancelled:"Rezervācija atcelta.",cannotCancel:"Atcelšana pieejama tikai līdz 1 stundai pirms seansa.",
    statusConfirmed:"Apstiprināta",statusCancelled:"Atcelta",movie:"Filma",date:"Datums",time:"Laiks",seats:"Vietas",
    admin:"Administrācija",adminLogin:"Administratora pieslēgšanās",username:"Lietotājvārds",adminPassword:"Parole",
    dashboard:"Vadības panelis",overview:"Pārskats",manageMovies:"Filmas un seansi",bookings:"Rezervācijas",settings:"Iestatījumi",
    totalMovies:"Filmas",screenings:"Seansi",totalBookings:"Rezervācijas",newMovie:"Pievienot filmu",editMovie:"Rediģēt filmu",
    title:"Filmas nosaukums",genre:"Kategorija",year:"Gads",poster:"Plakāta HTTPS saite",emoji:"Simbols",description:"Apraksts",
    status:"Publicēšanas statuss",showing:"Šobrīd rāda",coming:"Drīzumā",save:"Saglabāt",addShowtime:"Pievienot seansu",
    showtime:"Seansa laiks",saveShowtime:"Pievienot seansu",delete:"Noņemt",edit:"Rediģēt",noAdminMovies:"Filmu vēl nav.",
    noAdminBookings:"Rezervāciju vēl nav.",cancelAdmin:"Atcelt biļeti",hallOne:"1. zāle",hallTwo:"2. zāle",
    categories:"Kategorijas",categoryHint:"Kategoriju sarakstu veido filmu rediģēšanas laikā, ievadot kategorijas nosaukumu.",
    capacity:"Vietas katrā zālē",policy:"Atcelšanas noteikums",policyValue:"Līdz 1 stundai pirms seansa",
    adminOnly:"Poga Cinema ir viena administratora projekts. Administratīvās tiesības tiek piešķirtas tikai kontam, kas norādīts servera iestatījumos.",
    footer:"Izdomāts kino projekts · Poga Cinema",staff:"Admin",loading:"Ielādē...",error:"Kaut kas neizdevās. Mēģini vēlreiz.",
    required:"Aizpildi visus obligātos laukus.",chooseMovie:"Vispirms pieslēdzies, lai rezervētu vietas.",
    selectSeats:"Izvēlies vismaz vienu brīvu vietu.",maxSeven:"Maksimums 7 vietas vienā rezervācijā.",
    adminSaved:"Izmaiņas saglabātas.",movieDeleted:"Filma noņemta.",showtimeAdded:"Seanss pievienots.",
    cancelConfirm:"Vai tiešām vēlies atcelt šo rezervāciju?",adminCancelConfirm:"Atcelt šo rezervāciju un atbrīvot vietas?",
    loginError:"Nepareizs e-pasts vai parole.",sessionExpired:"Tava sesija beigusies. Pieslēdzies vēlreiz.",
    demoNotice:"Poga Cinema ir izdomāta kino vietne. Šeit netiek pārdotas īstas biļetes vai iekasēta nauda."
  },
  en: {
    home:"Home",movies:"Movies",now:"Now showing",soon:"Coming soon",signIn:"Sign in",account:"My account",
    heroEyebrow:"YOUR NEXT MOVIE NIGHT",featured:"FEATURED FILM",discover:"Find your next favourite.",
    heroText:"Choose a film, a showtime and your seats. Every reservation is free — simple, comfortable and online.",
    explore:"Explore movies",nowTitle:"Now showing",soonTitle:"Coming soon at Poga Cinema",all:"All",search:"Search movies...",
    noMovies:"There are no movies in this category yet.",book:"Choose a showtime",details:"About the film",duration:"min",age:"Age",
    free:"FREE",freeTicket:"Free digital ticket",hall:"Hall",selectTime:"Choose a showtime",
    noShows:"No showtimes have been added for this film yet.",chooseSeats:"Choose your seats",screen:"SCREEN",available:"Available",
    occupied:"Booked",selected:"Selected",selectedSeats:"Selected seats",maxSeats:"Choose up to 7 seats per reservation.",
    confirm:"Confirm free reservation",booking:"Reservation",success:"Reservation confirmed!",
    ticket:"Your digital ticket",code:"Booking code",download:"Download ticket",close:"Close",
    cancelRule:"You can cancel a reservation up to 1 hour before the show starts.",
    createAccount:"Create account",email:"Email",password:"Password",name:"Name",passwordHint:"At least 8 characters",
    haveAccount:"Already have an account? Sign in",needAccount:"New to Poga Cinema? Create an account",continueGoogle:"Continue with Google",
    googleSetup:"Google sign-in will be available after the administrator adds a Google Client ID.",
    signOut:"Sign out",myTickets:"My tickets",noBookings:"You do not have any reservations yet.",
    cancelBooking:"Cancel reservation",cancelled:"Reservation cancelled.",cannotCancel:"Cancellation is available until 1 hour before the show.",
    statusConfirmed:"Confirmed",statusCancelled:"Cancelled",movie:"Movie",date:"Date",time:"Time",seats:"Seats",
    admin:"Administration",adminLogin:"Administrator sign in",username:"Username",adminPassword:"Password",
    dashboard:"Dashboard",overview:"Overview",manageMovies:"Movies & showtimes",bookings:"Bookings",settings:"Settings",
    totalMovies:"Movies",screenings:"Showtimes",totalBookings:"Bookings",newMovie:"Add movie",editMovie:"Edit movie",
    title:"Movie title",genre:"Category",year:"Year",poster:"Poster HTTPS URL",emoji:"Icon",description:"Description",
    status:"Publishing status",showing:"Now showing",coming:"Coming soon",save:"Save",addShowtime:"Add showtime",
    showtime:"Showtime",saveShowtime:"Add showtime",delete:"Remove",edit:"Edit",noAdminMovies:"No movies yet.",
    noAdminBookings:"No bookings yet.",cancelAdmin:"Cancel ticket",hallOne:"Hall 1",hallTwo:"Hall 2",
    categories:"Categories",categoryHint:"Create and edit categories by entering a category name when editing a movie.",
    capacity:"Seats in each hall",policy:"Cancellation policy",policyValue:"Up to 1 hour before the show",
    adminOnly:"Poga Cinema is a single-admin project. Administrator access is limited to the account configured in the server environment.",
    footer:"A fictional cinema project · Poga Cinema",staff:"Admin",loading:"Loading...",error:"Something went wrong. Please try again.",
    required:"Please complete all required fields.",chooseMovie:"Sign in first to reserve seats.",
    selectSeats:"Choose at least one available seat.",maxSeven:"A reservation can contain up to 7 seats.",
    adminSaved:"Changes saved.",movieDeleted:"Movie removed.",showtimeAdded:"Showtime added.",
    cancelConfirm:"Are you sure you want to cancel this reservation?",adminCancelConfirm:"Cancel this reservation and release its seats?",
    loginError:"Incorrect email or password.",sessionExpired:"Your session has expired. Please sign in again.",
    demoNotice:"Poga Cinema is a fictional cinema website. No real tickets are sold and no money is collected."
  },
  ru: {
    home:"Главная",movies:"Фильмы",now:"Сейчас в прокате",soon:"Скоро",signIn:"Войти",account:"Мой аккаунт",
    heroEyebrow:"ТВОЙ СЛЕДУЮЩИЙ ВЕЧЕР КИНО",featured:"ФИЛЬМ НЕДЕЛИ",discover:"Найди свой следующий любимый фильм.",
    heroText:"Выбери фильм, сеанс и места. Каждое бронирование бесплатно — просто, удобно и онлайн.",
    explore:"Смотреть фильмы",nowTitle:"Сейчас в прокате",soonTitle:"Скоро в Poga Cinema",all:"Все",search:"Поиск фильмов...",
    noMovies:"В этой категории пока нет фильмов.",book:"Выбрать сеанс",details:"О фильме",duration:"мин",age:"Возраст",
    free:"БЕСПЛАТНО",freeTicket:"Бесплатный электронный билет",hall:"Зал",selectTime:"Выбери сеанс",
    noShows:"Для этого фильма пока нет сеансов.",chooseSeats:"Выбери места",screen:"ЭКРАН",available:"Свободно",
    occupied:"Занято",selected:"Выбрано",selectedSeats:"Выбранные места",maxSeats:"В одном бронировании можно выбрать до 7 мест.",
    confirm:"Подтвердить бесплатное бронирование",booking:"Бронирование",success:"Бронирование подтверждено!",
    ticket:"Твой электронный билет",code:"Код бронирования",download:"Скачать билет",close:"Закрыть",
    cancelRule:"Бронирование можно отменить не позднее чем за 1 час до сеанса.",
    createAccount:"Создать аккаунт",email:"Эл. почта",password:"Пароль",name:"Имя",passwordHint:"Не менее 8 символов",
    haveAccount:"Уже есть аккаунт? Войти",needAccount:"Нет аккаунта? Зарегистрироваться",continueGoogle:"Продолжить с Google",
    googleSetup:"Вход через Google станет доступен после настройки Google Client ID администратором.",
    signOut:"Выйти",myTickets:"Мои билеты",noBookings:"У тебя пока нет бронирований.",
    cancelBooking:"Отменить бронирование",cancelled:"Бронирование отменено.",cannotCancel:"Отмена доступна не позднее чем за 1 час до сеанса.",
    statusConfirmed:"Подтверждено",statusCancelled:"Отменено",movie:"Фильм",date:"Дата",time:"Время",seats:"Места",
    admin:"Администрирование",adminLogin:"Вход администратора",username:"Имя пользователя",adminPassword:"Пароль",
    dashboard:"Панель управления",overview:"Обзор",manageMovies:"Фильмы и сеансы",bookings:"Бронирования",settings:"Настройки",
    totalMovies:"Фильмы",screenings:"Сеансы",totalBookings:"Бронирования",newMovie:"Добавить фильм",editMovie:"Изменить фильм",
    title:"Название фильма",genre:"Категория",year:"Год",poster:"HTTPS-ссылка на постер",emoji:"Значок",description:"Описание",
    status:"Статус публикации",showing:"Сейчас в прокате",coming:"Скоро",save:"Сохранить",addShowtime:"Добавить сеанс",
    showtime:"Время сеанса",saveShowtime:"Добавить сеанс",delete:"Удалить",edit:"Изменить",noAdminMovies:"Фильмов пока нет.",
    noAdminBookings:"Бронирований пока нет.",cancelAdmin:"Отменить билет",hallOne:"Зал 1",hallTwo:"Зал 2",
    categories:"Категории",categoryHint:"Создавай категории, вводя название категории при добавлении или редактировании фильма.",
    capacity:"Мест в каждом зале",policy:"Правила отмены",policyValue:"Не позднее чем за 1 час до сеанса",
    adminOnly:"У проекта Poga Cinema один администратор. Доступ предоставляется только аккаунту, указанному в настройках сервера.",
    footer:"Вымышленный проект кинотеатра · Poga Cinema",staff:"Админ",loading:"Загрузка...",error:"Что-то пошло не так. Попробуй ещё раз.",
    required:"Заполни все обязательные поля.",chooseMovie:"Сначала войди, чтобы забронировать места.",
    selectSeats:"Выбери хотя бы одно свободное место.",maxSeven:"В одном бронировании можно выбрать не более 7 мест.",
    adminSaved:"Изменения сохранены.",movieDeleted:"Фильм удалён.",showtimeAdded:"Сеанс добавлен.",
    cancelConfirm:"Ты действительно хочешь отменить это бронирование?",adminCancelConfirm:"Отменить бронирование и освободить места?",
    loginError:"Неверный адрес эл. почты или пароль.",sessionExpired:"Срок действия сеанса истёк. Войди снова.",
    demoNotice:"Poga Cinema — вымышленный сайт кинотеатра. Здесь не продаются настоящие билеты и не принимаются платежи."
  }
};
const t = (key) => (words[state.language] && words[state.language][key]) || words.en[key] || key;
const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
}[char]));
const money = () => state.language === "lv" ? "0,00 €" : "€0.00";
const locale = () => ({ lv:"lv-LV", en:"en-GB", ru:"ru-RU" }[state.language]);
function dateLabel(date, options) {
  return new Intl.DateTimeFormat(locale(), options || { day:"numeric", month:"long", year:"numeric", timeZone:"Europe/Riga" })
    .format(new Date(date + "T12:00:00+02:00"));
}
function timeLabel(value) { return String(value || "").slice(0, 5); }
function toast(message) {
  const node = $("#toast");
  node.textContent = message;
  node.classList.add("visible");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => node.classList.remove("visible"), 3200);
}
async function api(path, options = {}) {
  const response = await fetch(API + path, {
    method: options.method || "GET",
    credentials: "same-origin",
    headers: options.body ? { "Content-Type":"application/json" } : {},
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(result.error || t("error"));
    error.status = response.status;
    throw error;
  }
  return result;
}
function showModal(content, wide = false) {
  const layer = $("#modalLayer");
  layer.innerHTML = '<div class="modal-backdrop"><section class="modal-card ' + (wide ? "modal-wide" : "") + '" role="dialog" aria-modal="true"><button class="modal-x" type="button" aria-label="Close">×</button><div class="modal-content">' + content + '</div></section></div>';
  layer.classList.remove("hidden");
  $(".modal-x", layer).onclick = closeModal;
  $(".modal-backdrop", layer).onclick = (event) => {
    if (event.target.classList.contains("modal-backdrop")) closeModal();
  };
  document.body.classList.add("modal-open");
}
function closeModal() {
  $("#modalLayer").classList.add("hidden");
  $("#modalLayer").innerHTML = "";
  document.body.classList.remove("modal-open");
}
function posterMarkup(movie, extraClass = "") {
  const art = movie.poster
    ? '<img src="' + esc(movie.poster) + '" alt="' + esc(movie.title) + ' poster" loading="lazy">'
    : '<div class="poster-fallback"><span>' + esc(movie.emoji || "🎬") + '</span><b>' + esc(movie.title) + '</b></div>';
  return '<div class="poster-art ' + extraClass + '">' + art + '<span class="poster-ribbon">' + (movie.status === "coming_soon" ? t("soon") : t("free")) + '</span></div>';
}
function showTimeButtons(movie) {
  if (!movie.screenings?.length) return '<p class="muted-line">' + t("noShows") + '</p>';
  return '<div class="showtime-list">' + movie.screenings.map((item) =>
    '<button class="showtime-button" data-book="' + esc(movie.id) + '" data-screening="' + esc(item.id) + '"><span>' +
    dateLabel(item.date, { day:"numeric", month:"short", timeZone:"Europe/Riga" }) + ' · ' + esc(timeLabel(item.time)) +
    '</span><small>' + esc(item.hall === 1 ? t("hallOne") : t("hallTwo")) + '</small><b>→</b></button>'
  ).join("") + '</div>';
}
function renderHeader() {
  $("#languageSelector").value = state.language;
  $("#accountButton").textContent = state.user ? state.user.name.split(" ")[0] : t("signIn");
  $("#accountButton").setAttribute("aria-label", state.user ? t("account") : t("signIn"));
  $$("#mainNav a").forEach((link) => link.classList.toggle("active", link.dataset.section === "movies" && location.hash === "#movies"));
}
function renderHero() {
  const featured = state.movies.find((movie) => movie.status === "now_showing") || state.movies[0];
  const host = $("#featuredMovie");
  if (!featured) {
    host.innerHTML = '<div class="hero-empty"><p class="eyebrow">' + t("heroEyebrow") + '</p><h1>' + t("discover") + '</h1><p>' + t("heroText") + '</p><a class="button button-primary" href="#movies">' + t("explore") + ' <span>↗</span></a></div>';
    return;
  }
  host.innerHTML = '<div class="hero-copy"><span class="eyebrow">' + t("heroEyebrow") + '</span><span class="feature-label">' + t("featured") + '</span>' +
    '<h1>' + esc(featured.title) + '</h1><p class="hero-description">' + esc(featured.description) + '</p>' +
    '<div class="hero-meta"><span>' + esc(featured.year) + '</span><i></i><span>' + esc(featured.genre) + '</span><i></i><span>' + esc(featured.duration) + ' ' + t("duration") + '</span></div>' +
    '<div class="hero-actions"><button class="button button-primary" data-movie="' + esc(featured.id) + '">' + t("book") + ' <span>↗</span></button><span class="hero-free"><b>0 €</b> ' + t("freeTicket") + '</span></div></div>' +
    '<div class="hero-poster-wrap">' + posterMarkup(featured, "hero-poster") + '<div class="poster-orbit"></div><div class="hero-sticker">POGA<br><b>CINEMA</b></div></div>';
}
function renderCatalog() {
  const filtered = state.movies.filter((movie) =>
    movie.status === state.tab &&
    (state.genre === "all" || movie.genre === state.genre) &&
    (!$("#movieSearch").value || movie.title.toLowerCase().includes($("#movieSearch").value.toLowerCase()))
  );
  $("#catalogTitle").textContent = state.tab === "now_showing" ? t("nowTitle") : t("soonTitle");
  $$("#catalogTabs button").forEach((button) => button.classList.toggle("active", button.dataset.tab === state.tab));
  $("#genreFilters").innerHTML = '<button class="genre-chip ' + (state.genre === "all" ? "active" : "") + '" data-genre="all">' + t("all") + '</button>' +
    state.categories.map((genre) => '<button class="genre-chip ' + (state.genre === genre ? "active" : "") + '" data-genre="' + esc(genre) + '">' + esc(genre) + '</button>').join("");
  $("#movieGrid").innerHTML = filtered.map((movie) =>
    '<article class="movie-card">' + posterMarkup(movie) + '<div class="movie-card-info"><div class="movie-card-meta"><span>' + esc(movie.genre) +
    '</span><span>' + esc(movie.duration) + ' ' + t("duration") + '</span><span>' + esc(movie.age) + '</span></div><h3>' + esc(movie.title) +
    '</h3><p>' + esc(movie.description) + '</p><div class="movie-card-bottom"><span class="free-price">0 € <small>' + t("free") + '</small></span>' +
    '<button class="text-button" data-movie="' + esc(movie.id) + '">' + (movie.status === "coming_soon" ? t("details") : t("book")) + ' <b>↗</b></button></div></div></article>'
  ).join("");
  $("#emptyMovies").classList.toggle("hidden", filtered.length > 0);
  $("#movieGrid").classList.toggle("hidden", filtered.length === 0);
}
function renderAll() {
  renderHeader();
  renderHero();
  renderCatalog();
  $("#disclaimer").textContent = t("demoNotice");
  $("#footerText").textContent = t("footer");
  $("#adminLink").textContent = t("staff");
  $("#nowNav").textContent = t("now");
  $("#soonNav").textContent = t("soon");
}
async function loadMovies() {
  const data = await api("/movies");
  state.movies = data.movies || [];
  state.categories = data.categories || [];
  renderAll();
}
function openMovie(movieId) {
  const movie = state.movies.find((item) => item.id === movieId);
  if (!movie) return;
  showModal('<div class="movie-modal-grid">' + posterMarkup(movie, "detail-poster") + '<div><span class="eyebrow">' + t("details") +
    '</span><h2>' + esc(movie.title) + '</h2><p class="modal-description">' + esc(movie.description) + '</p><div class="hero-meta"><span>' + esc(movie.year) +
    '</span><i></i><span>' + esc(movie.genre) + '</span><i></i><span>' + esc(movie.duration) + ' ' + t("duration") + '</span></div><p class="age-rating">' +
    t("age") + ': <b>' + esc(movie.age) + '</b></p>' + (movie.status === "coming_soon" ? '<span class="coming-badge">' + t("soon") + '</span>' :
    '<h3 class="modal-subtitle">' + t("selectTime") + '</h3>' + showTimeButtons(movie)) + '</div></div>');
  $$("[data-book]").forEach((button) => button.onclick = () => {
    const screening = movie.screenings.find((item) => item.id === button.dataset.screening);
    if (screening) startBooking(movie, screening);
  });
}
async function startBooking(movie, screening) {
  if (!state.user) {
    state.pendingScreening = { movie, screening };
    openAuth("login", t("chooseMovie"));
    return;
  }
  state.booking = { movie, screening, seats: [], map: [] };
  try {
    const result = await api("/screenings/" + encodeURIComponent(screening.id) + "/seats");
    state.booking.map = result.seats || [];
    drawSeatPicker();
  } catch (error) { toast(error.message); }
}
function drawSeatPicker() {
  const booking = state.booking;
  if (!booking) return;
  const rows = ["A","B","C","D","E"];
  const seatMarkup = rows.map((row) => '<div class="seat-row"><span class="row-letter">' + row + '</span>' +
    Array.from({length:8}, (_, index) => {
      const code = row + (index + 1);
      const seat = booking.map.find((item) => item.seat_code === code);
      const occupied = !seat || seat.occupied;
      const selected = booking.seats.includes(code);
      return '<button class="seat ' + (occupied ? "occupied" : "") + (selected ? " selected" : "") + '" data-seat="' + code + '" ' +
        (occupied ? "disabled" : "") + ' aria-label="' + code + '">' + (index + 1) + '</button>';
    }).join("") + '</div>').join("");
  showModal('<span class="eyebrow">' + t("booking") + '</span><h2>' + t("chooseSeats") + '</h2><p class="modal-lead">' +
    esc(booking.movie.title) + ' · ' + dateLabel(booking.screening.date) + ' · ' + esc(timeLabel(booking.screening.time)) +
    ' · ' + (booking.screening.hall === 1 ? t("hallOne") : t("hallTwo")) + '</p><div class="screen-bar">' + t("screen") + '</div>' +
    '<div class="seat-map">' + seatMarkup + '</div><div class="seat-legend"><span><i class="legend-dot"></i>' + t("available") +
    '</span><span><i class="legend-dot booked"></i>' + t("occupied") + '</span><span><i class="legend-dot chosen"></i>' + t("selected") +
    '</span></div><div class="seat-summary"><div><small>' + t("selectedSeats") + '</small><b>' +
    (booking.seats.length ? booking.seats.join(", ") : "—") + '</b></div><span>' + booking.seats.length + ' / 7</span></div><p class="hint">' +
    t("maxSeats") + '</p><div class="modal-actions"><button class="button button-quiet" id="seatBack">' + t("close") +
    '</button><button class="button button-primary" id="confirmSeats" ' + (!booking.seats.length ? "disabled" : "") + '>' + t("confirm") + ' · 0 €</button></div>');
  $$("[data-seat]").forEach((button) => button.onclick = () => {
    const code = button.dataset.seat;
    if (booking.seats.includes(code)) booking.seats = booking.seats.filter((seat) => seat !== code);
    else if (booking.seats.length < 7) booking.seats.push(code);
    else return toast(t("maxSeven"));
    drawSeatPicker();
  });
  $("#seatBack").onclick = closeModal;
  $("#confirmSeats").onclick = confirmBooking;
}
async function confirmBooking() {
  const booking = state.booking;
  if (!booking || !booking.seats.length) return toast(t("selectSeats"));
  const button = $("#confirmSeats");
  button.disabled = true;
  button.textContent = t("loading");
  try {
    const result = await api("/bookings", { method:"POST", body:{ screeningId:booking.screening.id, seats:booking.seats } });
    closeModal();
    showTicket({
      code: result.booking.code, movie: booking.movie.title, date: booking.screening.date,
      time: booking.screening.time, hall: booking.screening.hall, seats: booking.seats
    });
    await loadMovies();
  } catch (error) {
    toast(error.message);
    if (error.status === 409) startBooking(booking.movie, booking.screening);
  } finally {
    if ($("#confirmSeats")) $("#confirmSeats").disabled = false;
  }
}
function showTicket(ticket) {
  const body = '<div class="ticket-head"><span class="eyebrow">' + t("success") + '</span><h2>' + t("ticket") +
    '</h2><p>' + t("freeTicket") + '</p></div><div class="digital-ticket"><div class="ticket-main"><span class="ticket-brand">POGA <b>CINEMA</b></span><h3>' +
    esc(ticket.movie) + '</h3><div class="ticket-details"><div><small>' + t("date") + '</small><b>' + dateLabel(ticket.date) + '</b></div>' +
    '<div><small>' + t("time") + '</small><b>' + esc(timeLabel(ticket.time)) + '</b></div><div><small>' + t("hall") + '</small><b>' +
    (ticket.hall === 1 ? t("hallOne") : t("hallTwo")) + '</b></div><div><small>' + t("seats") + '</small><b>' + esc(ticket.seats.join(", ")) +
    '</b></div></div><small class="ticket-code-label">' + t("code") + '</small><strong class="ticket-code">' + esc(ticket.code) +
    '</strong></div><div class="ticket-qr"><div id="ticketQr"></div><small>SCAN AT ENTRY</small></div></div><p class="ticket-note">' +
    t("cancelRule") + '</p><div class="modal-actions"><button class="button button-quiet" id="ticketDone">' + t("close") +
    '</button><button class="button button-primary" id="ticketPrint">' + t("download") + '</button></div>';
  showModal(body);
  if (window.QRCode) new QRCode($("#ticketQr"), { text:ticket.code, width:144, height:144, colorDark:"#15171c", colorLight:"#ffffff", correctLevel:QRCode.CorrectLevel.H });
  else $("#ticketQr").textContent = ticket.code;
  $("#ticketDone").onclick = closeModal;
  $("#ticketPrint").onclick = () => window.print();
}
function openAuth(mode = "login", message = "") {
  const isRegister = mode === "register";
  showModal('<span class="eyebrow">POGA CINEMA</span><h2>' + (isRegister ? t("createAccount") : t("signIn")) +
    '</h2><p class="modal-lead">' + esc(message || t("chooseMovie")) + '</p><div class="auth-switch"><button id="authLogin" class="' +
    (!isRegister ? "active" : "") + '">' + t("signIn") + '</button><button id="authRegister" class="' + (isRegister ? "active" : "") +
    '">' + t("createAccount") + '</button></div><form id="authForm" class="form-stack">' +
    (isRegister ? '<label>' + t("name") + '<input name="name" required minlength="2" maxlength="70" autocomplete="name"></label>' : "") +
    '<label>' + t("email") + '<input name="email" type="email" required autocomplete="email"></label><label>' + t("password") +
    '<input name="password" type="password" required minlength="8" maxlength="100" autocomplete="' + (isRegister ? "new-password" : "current-password") +
    '" placeholder="' + t("passwordHint") + '"></label><button class="button button-primary" type="submit">' +
    (isRegister ? t("createAccount") : t("signIn")) + '</button></form><div class="auth-divider"><span>OR</span></div><div id="googleSignin" class="google-signin"></div>' +
    '<p class="google-note">' + t("googleSetup") + '</p>');
  $("#authLogin").onclick = () => openAuth("login");
  $("#authRegister").onclick = () => openAuth("register");
  $("#authForm").onsubmit = async (event) => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget).entries());
    try {
      const result = await api(isRegister ? "/account/register" : "/account/login", { method:"POST", body:form });
      state.user = result.user;
      renderHeader();
      closeModal();
      if (state.pendingScreening) {
        const pending = state.pendingScreening;
        state.pendingScreening = null;
        startBooking(pending.movie, pending.screening);
      } else {
        openAccount();
      }
    } catch (error) { toast(error.message); }
  };
  initGoogleSignin();
}
let googleScriptLoading = null;
function initGoogleSignin() {
  if (!state.config.googleClientId || !$("#googleSignin")) return;
  if (window.google?.accounts?.id) return renderGoogleButton();
  if (!googleScriptLoading) {
    googleScriptLoading = new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = resolve;
      script.onerror = resolve;
      document.head.appendChild(script);
    });
  }
  googleScriptLoading.then(renderGoogleButton);
}
function renderGoogleButton() {
  if (!window.google?.accounts?.id || !$("#googleSignin")) return;
  $("#googleSignin").innerHTML = "";
  google.accounts.id.initialize({
    client_id:state.config.googleClientId,
    callback:async (response) => {
      try {
        const result = await api("/account/google", { method:"POST", body:{ credential:response.credential } });
        state.user = result.user;
        renderHeader();
        closeModal();
        if (state.pendingScreening) {
          const pending = state.pendingScreening;
          state.pendingScreening = null;
          startBooking(pending.movie, pending.screening);
        } else openAccount();
      } catch (error) { toast(error.message); }
    }
  });
  google.accounts.id.renderButton($("#googleSignin"), { theme:"outline", size:"large", shape:"pill", text:"continue_with", width:280 });
}
async function openAccount() {
  if (!state.user) return openAuth("login");
  try {
    const result = await api("/account/bookings");
    const tickets = result.bookings || [];
    showModal('<span class="eyebrow">' + t("account") + '</span><h2>' + esc(state.user.name) + '</h2><p class="modal-lead">' +
      esc(state.user.email) + '</p><div class="account-toolbar"><h3>' + t("myTickets") + '</h3><button class="text-button" id="signOut">' +
      t("signOut") + ' ↗</button></div>' + (tickets.length ? '<div class="account-ticket-list">' + tickets.map((ticket) =>
        '<article class="account-ticket"><div><span class="status-pill ' + esc(ticket.status) + '">' + (ticket.status === "confirmed" ? t("statusConfirmed") : t("statusCancelled")) +
        '</span><h4>' + esc(ticket.movie) + '</h4><p>' + dateLabel(ticket.date) + ' · ' + esc(ticket.time) + ' · ' +
        (ticket.hall === 1 ? t("hallOne") : t("hallTwo")) + '</p><small>' + t("seats") + ': ' + esc(ticket.seats.join(", ")) + '</small><small>' +
        t("code") + ': ' + esc(ticket.code) + '</small></div><div class="ticket-actions">' +
        '<button class="text-button" data-account-ticket="' + esc(ticket.code) + '">' + t("ticket") + '</button>' +
        (ticket.status === "confirmed" ? '<button class="text-button" data-account-cancel="' + esc(ticket.code) + '">' + t("cancelBooking") + '</button>' : "") +
        '</div></article>'
      ).join("") + '</div>' : '<div class="empty-state">' + t("noBookings") + '</div>'));
    $("#signOut").onclick = async () => {
      try { await api("/account/logout", { method:"POST" }); } catch {}
      state.user = null;
      renderHeader();
      closeModal();
      toast(t("signOut"));
    };
    $$("[data-account-ticket]").forEach((button) => button.onclick = () => {
      const ticket = tickets.find((item) => item.code === button.dataset.accountTicket);
      if (ticket) showTicket({ code:ticket.code, movie:ticket.movie, date:ticket.date, time:ticket.time, hall:ticket.hall, seats:ticket.seats });
    });
    $$("[data-account-cancel]").forEach((button) => button.onclick = async () => {
      if (!confirm(t("cancelConfirm"))) return;
      try {
        await api("/account/bookings/" + encodeURIComponent(button.dataset.accountCancel) + "/cancel", { method:"POST" });
        toast(t("cancelled"));
        openAccount();
      } catch (error) { toast(error.message); }
    });
  } catch (error) {
    if (error.status === 401) {
      state.user = null;
      renderHeader();
      return openAuth("login", t("sessionExpired"));
    }
    toast(error.message);
  }
}
async function openAdmin() {
  try {
    const result = await api("/admin/me");
    state.admin = result.admin;
    state.adminTab = "overview";
    renderAdmin();
  } catch {
    showModal('<span class="eyebrow">POGA CINEMA</span><h2>' + t("adminLogin") + '</h2><form id="adminLoginForm" class="form-stack">' +
      '<label>' + t("username") + '<input name="username" required autocomplete="username"></label><label>' + t("adminPassword") +
      '<input name="password" type="password" required autocomplete="current-password"></label><button class="button button-primary">' +
      t("signIn") + '</button></form>');
    $("#adminLoginForm").onsubmit = async (event) => {
      event.preventDefault();
      const body = Object.fromEntries(new FormData(event.currentTarget).entries());
      try {
        const result = await api("/admin/login", { method:"POST", body });
        state.admin = result.admin;
        state.adminTab = "overview";
        renderAdmin();
      } catch (error) { toast(error.message); }
    };
  }
}
async function renderAdmin() {
  let data;
  try {
    const [movies, bookings] = await Promise.all([api("/admin/movies"), api("/admin/bookings")]);
    data = { movies:movies.movies || [], bookings:bookings.bookings || [] };
  } catch (error) { return toast(error.message); }
  const tabs = [["overview",t("overview")],["movies",t("manageMovies")],["bookings",t("bookings")],["settings",t("settings")]];
  showModal('<div class="admin-heading"><div><span class="eyebrow">' + t("admin") + '</span><h2>' + t("dashboard") +
    '</h2><p>' + esc(state.admin.username) + '</p></div><button class="text-button" id="adminLogout">' + t("signOut") + ' ↗</button></div>' +
    '<nav class="admin-tabs">' + tabs.map(([key,label]) => '<button data-admin-tab="' + key + '" class="' + (state.adminTab === key ? "active" : "") +
    '">' + label + '</button>').join("") + '</nav><div id="adminPane"></div>', true);
  $("#adminLogout").onclick = async () => {
    await api("/admin/logout", { method:"POST" }).catch(() => {});
    state.admin = null;
    closeModal();
  };
  $$("[data-admin-tab]").forEach((button) => button.onclick = () => {
    state.adminTab = button.dataset.adminTab;
    renderAdmin();
  });
  const pane = $("#adminPane");
  if (state.adminTab === "overview") {
    pane.innerHTML = '<div class="admin-stats"><div><strong>' + data.movies.filter((m) => m.active !== false).length + '</strong><span>' + t("totalMovies") +
      '</span></div><div><strong>' + data.movies.reduce((sum, m) => sum + (m.screenings?.length || 0), 0) + '</strong><span>' + t("screenings") +
      '</span></div><div><strong>' + data.bookings.length + '</strong><span>' + t("totalBookings") +
      '</span></div></div><div class="admin-welcome"><h3>POGA CINEMA</h3><p>' + t("adminOnly") +
      '</p><button class="button button-primary" id="goMovies">' + t("manageMovies") + ' ↗</button></div>';
    $("#goMovies").onclick = () => { state.adminTab = "movies"; renderAdmin(); };
  } else if (state.adminTab === "movies") {
    const movieOptions = data.movies.filter((movie) => movie.active !== false).map((movie) => '<option value="' + esc(movie.id) + '">' + esc(movie.title) + '</option>').join("");
    pane.innerHTML = '<div class="admin-section-head"><h3>' + t("manageMovies") + '</h3><button class="button button-primary" id="newMovie">' + t("newMovie") + ' +</button></div>' +
      '<form id="movieForm" class="admin-form"><h4 id="movieFormTitle">' + t("newMovie") + '</h4><input type="hidden" name="id">' +
      '<div class="admin-form-grid"><label>' + t("title") + '<input name="title" required maxlength="100"></label><label>' + t("genre") +
      '<input name="genre" required maxlength="40" placeholder="Action, Comedy, ..."></label><label>' + t("duration") +
      '<input name="duration" type="number" min="1" max="500" required></label><label>' + t("year") +
      '<input name="year" type="number" min="1900" max="2100" required value="' + new Date().getFullYear() + '"></label><label>' + t("age") +
      '<input name="age" maxlength="12" value="All ages"></label><label>' + t("emoji") +
      '<input name="emoji" maxlength="8" value="🎬"></label><label class="span-two">' + t("poster") +
      '<input name="poster" type="url" placeholder="https://..."></label><label class="span-two">' + t("description") +
      '<textarea name="description" rows="3" maxlength="1500"></textarea></label><label>' + t("status") +
      '<select name="status"><option value="now_showing">' + t("showing") + '</option><option value="coming_soon">' + t("coming") +
      '</option></select></label></div><div class="modal-actions"><button class="button button-primary" type="submit">' + t("save") +
      '</button><button class="button button-quiet" type="reset" id="clearMovieForm">' + t("close") + '</button></div></form>' +
      '<div class="admin-movie-list">' + (data.movies.length ? data.movies.map((movie) =>
        '<article class="admin-list-item"><div><b>' + esc(movie.emoji) + ' ' + esc(movie.title) + '</b><small>' + esc(movie.genre) + ' · ' +
        (movie.status === "coming_soon" ? t("coming") : t("showing")) + '</small><small>' + (movie.screenings || []).length + ' ' + t("screenings") +
        '</small>' + (movie.screenings || []).map((show) => '<small>' + dateLabel(show.date) + ' · ' + esc(show.time) + ' · ' + t("hall") + ' ' + show.hall +
          ' <button class="text-button danger-text" data-delete-screening="' + esc(show.id) + '">×</button></small>').join("") +
        '</div><div class="admin-actions"><button class="text-button" data-edit="' + esc(movie.id) + '">' + t("edit") +
        '</button><button class="text-button" data-add-show="' + esc(movie.id) + '">' + t("addShowtime") +
        '</button>' + (movie.active === false ? "" : '<button class="text-button danger-text" data-delete-movie="' + esc(movie.id) + '">' + t("delete") + '</button>') +
        '</div></article>'
      ).join("") : '<p class="muted-line">' + t("noAdminMovies") + '</p>') + '</div><form id="showtimeForm" class="admin-form compact-form"><h4>' +
      t("addShowtime") + '</h4><div class="admin-form-grid"><label>' + t("movie") + '<select name="movieId" required>' + movieOptions +
      '</select></label><label>' + t("date") + '<input name="date" type="date" required min="' + new Date().toISOString().slice(0,10) + '"></label><label>' +
      t("time") + '<input name="time" type="time" required></label><label>' + t("hall") +
      '<select name="hall"><option value="1">' + t("hallOne") + '</option><option value="2">' + t("hallTwo") +
      '</option></select></label></div><button class="button button-primary">' + t("saveShowtime") + '</button></form>';
    $("#newMovie").onclick = () => {
      const form = $("#movieForm");
      form.reset();
      form.elements.id.value = "";
      $("#movieFormTitle").textContent = t("newMovie");
    };
    $("#clearMovieForm").onclick = () => { $("#movieForm").reset(); $("#movieForm").elements.id.value = ""; };
    $("#movieForm").onsubmit = async (event) => {
      event.preventDefault();
      const form = Object.fromEntries(new FormData(event.currentTarget).entries());
      const id = form.id;
      delete form.id;
      form.duration = Number(form.duration);
      form.year = Number(form.year);
      try {
        await api(id ? "/admin/movies/" + encodeURIComponent(id) : "/admin/movies", { method:id ? "PUT" : "POST", body:form });
        toast(t("adminSaved"));
        renderAdmin();
        loadMovies();
      } catch (error) { toast(error.message); }
    };
    $$("[data-edit]").forEach((button) => button.onclick = () => {
      const movie = data.movies.find((item) => item.id === button.dataset.edit);
      const form = $("#movieForm");
      for (const key of ["id","title","genre","duration","year","age","emoji","poster","description","status"]) form.elements[key].value = key === "id" ? movie.id : (movie[key] ?? "");
      $("#movieFormTitle").textContent = t("editMovie");
      form.scrollIntoView({ behavior:"smooth", block:"center" });
    });
    $$("[data-delete-screening]").forEach((button) => button.onclick = async () => {
      if (!confirm(t("delete") + " " + t("showtime") + "?")) return;
      try { await api("/admin/screenings/" + encodeURIComponent(button.dataset.deleteScreening), { method:"DELETE" }); toast(t("adminSaved")); renderAdmin(); loadMovies(); }
      catch (error) { toast(error.message); }
    });
    $$("[data-delete-movie]").forEach((button) => button.onclick = async () => {
      if (!confirm(t("delete") + " " + data.movies.find((m) => m.id === button.dataset.deleteMovie).title + "?")) return;
      try { await api("/admin/movies/" + encodeURIComponent(button.dataset.deleteMovie), { method:"DELETE" }); toast(t("movieDeleted")); renderAdmin(); loadMovies(); }
      catch (error) { toast(error.message); }
    });
    $$("[data-add-show]").forEach((button) => button.onclick = () => {
      $("#showtimeForm").elements.movieId.value = button.dataset.addShow;
      $("#showtimeForm").scrollIntoView({ behavior:"smooth", block:"center" });
    });
    $("#showtimeForm").onsubmit = async (event) => {
      event.preventDefault();
      const form = Object.fromEntries(new FormData(event.currentTarget).entries());
      form.hall = Number(form.hall);
      try { await api("/admin/screenings", { method:"POST", body:form }); toast(t("showtimeAdded")); renderAdmin(); loadMovies(); }
      catch (error) { toast(error.message); }
    };
  } else if (state.adminTab === "bookings") {
    pane.innerHTML = '<h3>' + t("bookings") + '</h3><div class="admin-booking-list">' + (data.bookings.length ? data.bookings.map((item) =>
      '<article class="admin-list-item"><div><b>' + esc(item.movie) + ' · ' + esc(item.name) + '</b><small>' + esc(item.email) +
      '</small><small>' + dateLabel(item.date) + ' · ' + esc(item.time) + ' · ' + t("hall") + ' ' + item.hall + ' · ' + t("seats") +
      ': ' + esc(item.seats.join(", ")) + '</small><small>' + t("code") + ': ' + esc(item.code) + '</small></div><div class="admin-actions"><span class="status-pill ' +
      esc(item.status) + '">' + (item.status === "confirmed" ? t("statusConfirmed") : t("statusCancelled")) + '</span>' +
      (item.status === "confirmed" ? '<button class="text-button danger-text" data-admin-cancel="' + esc(item.code) + '">' + t("cancelAdmin") + '</button>' : "") +
      '</div></article>'
    ).join("") : '<p class="muted-line">' + t("noAdminBookings") + '</p>') + '</div>';
    $$("[data-admin-cancel]").forEach((button) => button.onclick = async () => {
      if (!confirm(t("adminCancelConfirm"))) return;
      try { await api("/admin/bookings/" + encodeURIComponent(button.dataset.adminCancel) + "/cancel", { method:"POST" }); renderAdmin(); }
      catch (error) { toast(error.message); }
    });
  } else {
    pane.innerHTML = '<div class="settings-card"><h3>' + t("settings") + '</h3><div class="settings-row"><span>' + t("capacity") +
      '</span><b>40</b></div><div class="settings-row"><span>' + t("hall") + '</span><b>2</b></div><div class="settings-row"><span>' +
      t("policy") + '</span><b>' + t("policyValue") + '</b></div><h4>' + t("categories") + '</h4><p>' + t("categoryHint") +
      '</p><div class="category-cloud">' + [...new Set(data.movies.map((m) => m.genre))].map((genre) => '<span>' + esc(genre) + '</span>').join("") +
      '</div><p class="muted-line">' + t("adminOnly") + '</p></div>';
  }
}
function changeLanguage(language) {
  if (!words[language]) return;
  state.language = language;
  localStorage.setItem("poga-language", language);
  renderAll();
}
async function init() {
  try { state.config = await api("/config"); } catch {}
  try { state.user = (await api("/account/me")).user; } catch { state.user = null; }
  try { await loadMovies(); } catch (error) { toast(error.message); }
  renderAll();

  $("#languageSelector").onchange = (event) => changeLanguage(event.target.value);
  $("#accountButton").onclick = () => openAccount();
  $("#catalogTabs").onclick = (event) => {
    const button = event.target.closest("[data-tab]");
    if (!button) return;
    state.tab = button.dataset.tab;
    state.genre = "all";
    renderCatalog();
  };
  $("#genreFilters").onclick = (event) => {
    const button = event.target.closest("[data-genre]");
    if (!button) return;
    state.genre = button.dataset.genre;
    renderCatalog();
  };
  $("#movieGrid").onclick = (event) => {
    const button = event.target.closest("[data-movie]");
    if (button) openMovie(button.dataset.movie);
  };
  $("#featuredMovie").onclick = (event) => {
    const button = event.target.closest("[data-movie]");
    if (button) openMovie(button.dataset.movie);
  };
  $("#movieSearch").oninput = renderCatalog;
  $("#adminLink").onclick = openAdmin;
  $$("#mainNav a").forEach((link) => link.addEventListener("click", () => $("#mainNav").classList.remove("open")));
  $("#nowNav").onclick = () => { state.tab = "now_showing"; state.genre = "all"; renderCatalog(); };
  $("#soonNav").onclick = () => { state.tab = "coming_soon"; state.genre = "all"; renderCatalog(); };
  $("#mobileMenu").onclick = () => $("#mainNav").classList.toggle("open");
  $("#refreshMovies").onclick = loadMovies;
}
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeModal();
});
document.addEventListener("DOMContentLoaded", init);
