import Image from "next/image";
import CopyEmail from "@/components/CopyEmail";
import GroupBar from "@/components/GroupBar";
import Header from "@/components/Header";
import HeroHours from "@/components/HeroHours";
import OpeningStatus from "@/components/OpeningStatus";
import PromoPopup from "@/components/PromoPopup";
import Snow from "@/components/Snow";
import { Arrow, Calendar, Clock, Instagram, Mail, Pin, Snowflake, Star } from "@/components/Icons";
import {
  events,
  galleryImages,
  menuImages,
  openingHours,
  openingHoursNote,
  press,
  site,
  specialHours,
  type SiteEvent,
} from "@/lib/site";
import { drinks, food, tx } from "@/lib/menu";
import { getDict, localeInfo, locales, type Locale } from "@/lib/i18n";
import { isSeasonOver } from "@/lib/season";

function pageUrl(lang: Locale) {
  const path = localeInfo[lang].path;
  return path === "/" ? `${site.url}/` : `${site.url}${path}`;
}

/** Datum (JJJJ-MM-TT) in der Sprache der Seite, Zeitzone Zürich. */
function formatDate(date: string, lang: Locale, opts: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(localeInfo[lang].htmlLang, { timeZone: "Europe/Zurich", ...opts }).format(
    new Date(`${date}T12:00:00+01:00`),
  );
}

/** Fertige E-Mail für Gruppenanfragen (nach Saisonende: Anfrage für die nächste Saison). */
function reservationMailto(lang: Locale, over = false) {
  const t = getDict(lang);
  const r = over ? t.offseason : t.reservation;
  return `mailto:${site.email}?subject=${encodeURIComponent(r.subject)}&body=${encodeURIComponent(r.body)}`;
}

function JsonLd({ lang, over }: { lang: Locale; over: boolean }) {
  const t = getDict(lang);
  const faqItems = over ? t.faq.items.slice(1) : [...t.reservation.faq, ...t.faq.items];
  const url = pageUrl(lang);
  const place = {
    "@type": "Place",
    name: `${site.address.street}, ${site.address.city}`,
    geo: { "@type": "GeoCoordinates", latitude: site.geo.lat, longitude: site.geo.lng },
    address: {
      "@type": "PostalAddress",
      streetAddress: site.address.street,
      postalCode: site.address.zip,
      addressLocality: site.address.city,
      addressRegion: "SO",
      addressCountry: site.address.country,
    },
  };
  const images = [
    `${site.url}/og-image.jpg`,
    `${site.url}/images/ort/vogelperspektive.jpg`,
    `${site.url}${posterSrc(lang)}`,
  ];
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${site.url}/#website`,
        url: `${site.url}/`,
        name: site.name,
        inLanguage: locales.map((l) => localeInfo[l].htmlLang),
      },
      {
        "@type": "WebPage",
        "@id": `${url}#webpage`,
        url,
        name: over ? t.offseason.metaTitle : t.meta.title,
        description: over ? t.offseason.metaDescription : t.meta.description,
        inLanguage: localeInfo[lang].htmlLang,
        isPartOf: { "@id": `${site.url}/#website` },
      },
      {
        "@type": "BarOrPub",
        "@id": `${site.url}/#betrieb`,
        name: site.name,
        alternateName: ["Winterpost Solothurn", "Winter Post", "Winterpost"],
        slogan: t.claim,
        description: t.meta.description,
        url,
        email: site.email,
        hasMap: site.mapsUrl,
        image: images,
        logo: `${site.url}/icon-512.png`,
        servesCuisine: ["Heisse Maroni", "Glühwein", "Raclette", "Bratwurst", "Grill", "Schweizer Winterküche"],
        acceptsReservations: true,
        hasMenu: {
          "@type": "Menu",
          url: `${url}#karte`,
          inLanguage: localeInfo[lang].htmlLang,
          hasMenuSection: [
            { title: t.menu.foodTitle, items: food },
            ...drinks.map((g) => ({ title: g.title[lang], items: g.items })),
          ].map((section) => ({
            "@type": "MenuSection",
            name: section.title,
            hasMenuItem: section.items.map((item) => ({
              "@type": "MenuItem",
              name: [tx(item.name, lang), item.size].filter(Boolean).join(" "),
              ...(item.detail ? { description: tx(item.detail, lang) } : {}),
              ...(item.veg ? { suitableForDiet: "https://schema.org/VegetarianDiet" } : {}),
              ...(item.price ? { offers: { "@type": "Offer", price: item.price, priceCurrency: "CHF" } } : {}),
            })),
          })),
        },
        priceRange: "CHF 3.50–14",
        currenciesAccepted: "CHF",
        // Zahlungsarten bestätigt von Ferhat (22.12.): TWINT und Bargeld
        paymentAccepted: "Cash, TWINT",
        sameAs: [site.instagram],
        address: place.address,
        geo: { "@type": "GeoCoordinates", latitude: site.geo.lat, longitude: site.geo.lng },
        ...(press.length
          ? {
              subjectOf: press.map((p) => ({
                "@type": "NewsArticle",
                headline: p.title,
                url: p.url,
                datePublished: p.date,
                inLanguage: "de-CH",
                publisher: { "@type": "Organization", name: p.outlet },
                ...(p.author ? { author: { "@type": "Person", name: p.author } } : {}),
                ...(p.paywall ? { isAccessibleForFree: false } : {}),
              })),
            }
          : {}),
        openingHoursSpecification: [
          ...openingHours.flatMap((o) =>
            o.slots.map(([opens, closes]) => ({
              "@type": "OpeningHoursSpecification",
              dayOfWeek: o.days.map((d) => `https://schema.org/${d}`),
              opens,
              closes,
              validFrom: site.openingDate,
              validThrough: site.closingDate,
            })),
          ),
          ...specialHours.map((h) => ({
            "@type": "OpeningHoursSpecification",
            validFrom: h.date,
            validThrough: h.date,
            ...(h.opens
              ? { opens: h.opens, ...(h.closes ? { closes: h.closes } : {}) }
              : { opens: "00:00", closes: "00:00" }),
          })),
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        inLanguage: localeInfo[lang].htmlLang,
        mainEntity: faqItems.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
      {
        "@type": "Event",
        "@id": `${url}#event`,
        name: `${site.name}: ${t.claim}`,
        description: t.meta.description,
        inLanguage: localeInfo[lang].htmlLang,
        startDate: site.openingDate,
        endDate: site.closingDate,
        eventStatus: "https://schema.org/EventScheduled",
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        isAccessibleForFree: true,
        image: images,
        location: place,
        organizer: { "@id": `${site.url}/#betrieb` },
        url,
        ...(events.length
          ? {
              subEvent: events.map((e) => ({
                "@type": "Event",
                name: e.title[lang],
                description: e.text[lang],
                startDate: e.start ? `${e.date}T${e.start}:00+01:00` : e.date,
                ...(e.end ? { endDate: `${e.date}T${e.end}:00+01:00` } : {}),
                eventStatus: "https://schema.org/EventScheduled",
                eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
                location: place,
                url: `${url}#events`,
                ...(e.image ? { image: `${site.url}${e.image}` } : {}),
              })),
            }
          : {}),
      },
    ],
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

/** Deutsch = Original-Plakat des Kunden, sonst übersetzte Version. */
const posterSrc = (lang: Locale) =>
  lang === "de" ? "/images/poster.jpg" : `/images/poster-${lang}.jpg`;

function EventCard({ e, lang, past }: { e: SiteEvent; lang: Locale; past?: boolean }) {
  const t = getDict(lang);
  return (
    <li className={`event-card${e.image ? " event-card--poster" : ""}${past ? " event-card--past" : ""}`}>
      {e.image && (
        <a
          href={e.image}
          className="event-card__poster"
          target="_blank"
          rel="noopener noreferrer"
          aria-label={e.title[lang]}
        >
          <Image src={e.image} alt={e.title[lang]} width={900} height={1597} sizes="(max-width: 760px) 60vw, 160px" />
        </a>
      )}
      <p className="event-card__date">
        <span className="event-card__day">{formatDate(e.date, lang, { day: "numeric" })}</span>
        <span className="event-card__month">{formatDate(e.date, lang, { month: "short" })}</span>
      </p>
      <div className="event-card__body">
        <p className="event-card__meta">
          {past && <span className="event-card__past">{t.events.past}</span>}
          {formatDate(e.date, lang, { weekday: "long" })}
          {e.start && (
            <>
              {" · "}
              {e.start}
              {e.end && `–${e.end}`}
              {t.events.time && ` ${t.events.time}`}
            </>
          )}
        </p>
        <h3 className="event-card__title">{e.title[lang]}</h3>
        <p className="event-card__text">{e.text[lang]}</p>
      </div>
    </li>
  );
}

export default function HomePage({ lang }: { lang: Locale }) {
  const t = getDict(lang);
  const over = isSeasonOver();
  const groups = over ? { ...t.reservation, ...t.offseason } : t.reservation;
  const mailto = reservationMailto(lang, over);
  // Kommende Events oben; vergangene darunter abgeschwächt als "Rückblick" (Datum in Zürich).
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Zurich" }).format(new Date());
  const upcoming = events.filter((e) => e.date >= today);
  const past = events.filter((e) => e.date < today).reverse();
  const upcomingHours = specialHours.filter((h) => h.date >= today);
  const languages = locales.map((l) => ({
    code: l,
    label: localeInfo[l].label,
    name: localeInfo[l].name,
    href: localeInfo[l].path,
    hrefLang: localeInfo[l].htmlLang,
  }));

  return (
    <>
      <JsonLd lang={lang} over={over} />
      <a href="#inhalt" className="skip-link">
        {t.skip}
      </a>
      <div className="airmail-bar" aria-hidden="true" />
      <Header nav={t.nav} lang={lang} languages={languages} cta={over ? t.offseason.cta : t.nav.groupCta} />

      <main id="inhalt">
        {/* ---------- HERO ---------- */}
        <section className="hero" id="top">
          <Snow count={46} />
          <div className="hero__glow" aria-hidden="true" />
          <div className="container hero__grid">
            <div className="hero__copy">
              <p className="eyebrow eyebrow--light">
                <Snowflake className="eyebrow__icon" />
                {t.hero.eyebrow}
              </p>
              <h1 className="hero__title">
                <span className="sr-only">{site.name}: </span>
                <span>{t.hero.title1}</span>
                <span>{t.hero.title2}</span>
              </h1>
              <p className="hero__lead">{over ? t.offseason.heroLead : t.hero.lead}</p>

              <div className="hero__stamp-row">
                {!over && <HeroHours labels={t.nav} lang={lang} />}
                <div className="hero__facts">
                  <p className="hero__hours">
                    <Calendar className="hero__hours-icon" />
                    {over ? t.offseason.heroUntil : t.hero.until}
                  </p>
                </div>
              </div>

              <div className="hero__actions">
                <a href="#angebot" className="btn btn--red">
                  {t.hero.ctaMenu} <Arrow className="btn__icon" />
                </a>
                <a href={site.mapsUrl} className="btn btn--ghost" target="_blank" rel="noopener noreferrer">
                  <Pin className="btn__icon" /> {t.hero.ctaRoute}
                </a>
              </div>

              <OpeningStatus labels={t.status} />
            </div>

            <div className="hero__visual">
              <div className="postcard-stack">
                <figure className="postcard postcard--hero">
                  <Image
                    src={posterSrc(lang)}
                    alt={t.hero.posterAlt}
                    width={1290}
                    height={1601}
                    priority
                    sizes="(max-width: 900px) 320px, 440px"
                  />
                </figure>
                <div className="ring-stamp" aria-hidden="true">
                  <svg viewBox="0 0 200 200" className="ring-stamp__ring">
                    <defs>
                      <path id="ring" d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0" />
                    </defs>
                    <circle cx="100" cy="100" r="96" />
                    <circle cx="100" cy="100" r="54" />
                    <text>
                      <textPath href="#ring" startOffset="0" textLength="458" lengthAdjust="spacing">
                        {t.hero.ring}
                      </textPath>
                    </text>
                  </svg>
                  <Snowflake className="ring-stamp__flake" />
                </div>
              </div>
            </div>
          </div>
          <a href="#idee" className="hero__scroll" aria-label={t.hero.scroll}>
            <span />
          </a>
        </section>

        {/* ---------- TICKER ---------- */}
        <div className="ticker" aria-hidden="true">
          <div className="ticker__track">
            {[0, 1].map((k) => (
              <div className="ticker__group" key={k}>
                {t.ticker.map((w) => (
                  <span key={w + k} className="ticker__item">
                    {w}
                    <Snowflake className="ticker__flake" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* ---------- IDEE ---------- */}
        <section className="section paper" id="idee">
          <div className="container idea">
            <article className="letter">
              <Image
                src="/images/logo-stempel.png"
                alt=""
                width={120}
                height={120}
                className="letter__postmark"
              />
              <p className="letter__kicker">{t.letter.kicker}</p>
              <h2 className="letter__title">{t.letter.title}</h2>
              <div className="letter__body">
                {t.letter.paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
              <p className="letter__sign">{t.letter.sign}</p>
            </article>

            <div className="idea__side">
              <p className="eyebrow">{t.idea.eyebrow}</p>
              <h2 className="section-title">{t.idea.title}</h2>
              <p className="section-lead">{t.idea.lead}</p>
              <ul className="features">
                {t.idea.features.map((f, i) => (
                  <li key={f.t} className="feature">
                    <span className="feature__icon">{i === 0 ? <Pin /> : i === 1 ? <Clock /> : <Snowflake />}</span>
                    <div>
                      <h3>{f.t}</h3>
                      <p>{f.d}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ---------- DER ORT ---------- */}
        <section className="section night place" id="ort">
          <Snow count={22} />
          <div className="container place__inner">
            <header className="section-head section-head--light">
              <p className="eyebrow eyebrow--light">{t.place.eyebrow}</p>
              <h2 className="section-title section-title--light">{t.place.title}</h2>
              <p className="section-lead section-lead--light">{t.place.lead}</p>
            </header>

            <div className="gallery">
              {t.place.gallery.map((g, i) => (
                <figure key={galleryImages[i]} className={`gallery__item gallery__item--${i + 1}`}>
                  <Image
                    src={galleryImages[i]}
                    alt={g.alt}
                    fill
                    sizes={i === 0 ? "(max-width: 900px) 100vw, 66vw" : "(max-width: 900px) 100vw, 33vw"}
                  />
                  <figcaption>{g.caption}</figcaption>
                </figure>
              ))}
            </div>
            <p className="place__note">{t.place.note}</p>
          </div>
        </section>

        {/* ---------- ANGEBOT ---------- */}
        <section className="section paper paper--alt" id="angebot">
          <div className="container">
            <header className="section-head">
              <p className="eyebrow">{t.menu.eyebrow}</p>
              <h2 className="section-title">{t.menu.title}</h2>
              <p className="section-lead">{t.menu.lead}</p>
            </header>

            <ul className="menu-grid">
              {t.menu.items.map((item, i) => (
                <li key={item.name} className={`menu-card ${i < 2 ? "menu-card--wide" : ""}`}>
                  <div className="menu-card__photo">
                    <Image
                      src={menuImages[i].src}
                      alt={item.alt}
                      fill
                      sizes={i < 2 ? "(max-width: 700px) 100vw, 50vw" : "(max-width: 700px) 100vw, 33vw"}
                    />
                    <span className="menu-card__price">
                      {menuImages[i].from && `${t.menu.priceFrom} `}CHF {menuImages[i].price}
                    </span>
                  </div>
                  <div className="menu-card__body">
                    <p className="menu-card__cat">{item.category}</p>
                    <h3 className="menu-card__name">{item.name}</h3>
                    <p className="menu-card__text">{item.text}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="boards" id="karte">
              <article className="board board--food">
                <header className="board__head">
                  <p className="board__eyebrow">{t.menu.foodEyebrow}</p>
                  <h3 className="board__title">{t.menu.foodTitle}</h3>
                </header>
                <ul className="board__list">
                  {food.map((item) => (
                    <li key={tx(item.name, "de")} className="board__item board__item--food">
                      <div className="board__row">
                        <span className="board__name">
                          {tx(item.name, lang)}
                        </span>
                        <span className="board__dots" aria-hidden="true" />
                        {item.price ? (
                          <span className="board__price">
                            <small>CHF</small> {item.price}
                          </span>
                        ) : (
                          <span className="board__new">{t.menu.newLabel}</span>
                        )}
                      </div>
                      {item.detail && (
                        <p className="board__detail">
                          {item.price && item.isNew && <span className="board__new board__new--inline">{t.menu.newLabel}</span>}
                          {item.veg && <span className="board__veg">{t.menu.vegLabel}</span>}
                          {tx(item.detail, lang)}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
                <Snowflake className="board__flake" />
              </article>

              <article className="board board--drinks">
                <header className="board__head">
                  <p className="board__eyebrow">{t.menu.drinksEyebrow}</p>
                  <h3 className="board__title">{t.menu.drinksTitle}</h3>
                </header>
                <div className="board__groups">
                  {drinks.map((group) => (
                    <section key={group.title.de} className="board__group">
                      <h4 className="board__group-title">{group.title[lang]}</h4>
                      <ul className="board__list">
                        {group.items.map((item) => (
                          <li key={tx(item.name, "de")} className="board__item">
                            <div className="board__row">
                              <span className="board__name">
                                {tx(item.name, lang)}
                                {item.detail && <span className="board__extra"> {tx(item.detail, lang)}</span>}
                                {item.size && <span className="board__size">{item.size}</span>}
                              </span>
                              <span className="board__dots" aria-hidden="true" />
                              <span className="board__price">{item.price}</span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
                <p className="board__deposit">
                  {t.menu.deposit}
                  <span className="board__deposit-fee">{t.menu.depositFee}</span>
                </p>
              </article>
            </div>
            <p className="menu-note">
              <Snowflake className="menu-note__icon" />
              {t.menu.note}
            </p>
            <p className="group-nudge">
              <span>{t.reservation.nudge}</span>
              <a href="#reservation" className="btn btn--red">
                <Mail className="btn__icon" /> {over ? t.offseason.cta : t.reservation.cta}
              </a>
            </p>
          </div>
        </section>

        {/* ---------- GRUPPEN & RESERVATION ---------- */}
        <section className="section paper" id="reservation">
          <div className="container reservation">
            <div className="reservation__intro">
              <p className="eyebrow">{groups.eyebrow}</p>
              <h2 className="section-title">{groups.title}</h2>
              <p className="section-lead">{groups.lead}</p>
              {!over && (
                <p className="reservation__season">
                  <Calendar className="reservation__season-icon" /> {t.reservation.season}
                  <a href="#oeffnungszeiten">{t.reservation.hours}</a>
                </p>
              )}
              <ul className="reservation__occasions">
                {t.reservation.occasions.map((o) => (
                  <li key={o.t} className="care__card">
                    <h3>{o.t}</h3>
                    <p>{o.d}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div className="reservation__card">
              <p className="reservation__airmail">{t.contact.airmail}</p>
              <h3 className="reservation__how">{groups.howTitle}</h3>
              <ol className="reservation__steps">
                {groups.how.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <a href={mailto} className="btn btn--red btn--block">
                <Mail className="btn__icon" /> {groups.cta}
              </a>
              <CopyEmail
                email={site.email}
                label={t.reservation.copyLabel}
                copy={t.reservation.copy}
                copied={t.reservation.copied}
              />
              <p className="reservation__note">{t.reservation.note}</p>
            </div>
          </div>
          {!over && (
            <div className="container faq group-faq">
              <h3 className="group-faq__title">{t.reservation.faqTitle}</h3>
              <div className="faq__list">
                {t.reservation.faq.map((f) => (
                  <details key={f.q} className="faq__item">
                    <summary className="faq__q">{f.q}</summary>
                    <p className="faq__a">{f.a}</p>
                  </details>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* ---------- EVENTS ---------- */}
        <section className="section paper" id="events">
          <div className="container">
            <header className="section-head">
              <p className="eyebrow">{t.events.eyebrow}</p>
              <h2 className="section-title">{t.events.title}</h2>
              <p className="section-lead">{t.events.lead}</p>
            </header>
            {upcoming.length > 0 ? (
              <ul className="events">
                {upcoming.map((e) => (
                  <EventCard key={`${e.date}-${e.title.de}`} e={e} lang={lang} />
                ))}
              </ul>
            ) : (
              <div className="events-empty">
                <Snowflake className="events-empty__icon" />
                <div>
                  <h3 className="events-empty__title">{t.events.emptyTitle}</h3>
                  <p className="events-empty__text">{t.events.emptyText}</p>
                </div>
                <a href={site.instagram} className="btn btn--red" target="_blank" rel="noopener noreferrer">
                  <Instagram className="btn__icon" /> {site.instagramHandle}
                </a>
              </div>
            )}
            {past.length > 0 && (
              <>
                <p className="events-past-title">{t.events.pastTitle}</p>
                <ul className="events events--past">
                  {past.map((e) => (
                    <EventCard key={`${e.date}-${e.title.de}`} e={e} lang={lang} past />
                  ))}
                </ul>
              </>
            )}
          </div>
        </section>

        {/* ---------- BESUCH ---------- */}
        <section className="section night" id="besuch">
          <Snow count={28} />
          <div className="container visit">
            <div className="visit__hours">
              <p className="eyebrow eyebrow--light">{t.visit.eyebrow}</p>
              <h2 className="section-title section-title--light">{t.visit.title}</h2>
              <dl className="timetable">
                <div className="timetable__row">
                  <dt><Calendar className="timetable__icon" /> {t.visit.season}</dt>
                  <dd>{t.visit.seasonValue}</dd>
                </div>
                <div className="timetable__row">
                  <dt><Pin className="timetable__icon" /> {t.visit.location}</dt>
                  <dd>{site.address.street}, {site.address.zip} {site.address.city}</dd>
                </div>
              </dl>
              {over ? (
                <p className="weekly-hours weekly-hours--over" id="oeffnungszeiten">
                  {t.offseason.hoursNote}
                </p>
              ) : (
              <>
              <div className="weekly-hours" id="oeffnungszeiten">
                <h3 className="special-hours__title">
                  <Clock className="timetable__icon" /> {t.visit.hours}
                </h3>
                <dl className="timetable timetable--hours">
                  {openingHours.map((o) => (
                    <div key={o.days.join()} className="timetable__row">
                      <dt>{o.label[lang]}</dt>
                      <dd>
                        {o.slots.map(([a, b]) => (
                          <span key={a} className="timetable__slot">
                            {a}&nbsp;–&nbsp;{b}
                          </span>
                        ))}
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className="weekly-hours__note">{openingHoursNote[lang]}</p>
              </div>
              <p className="visit__hint">{t.visit.hint}</p>
              <div className="special-hours">
                <h3 className="special-hours__title">
                  <Calendar className="timetable__icon" /> {t.visit.special.title}
                </h3>
                {upcomingHours.length > 0 ? (
                  <dl className="timetable timetable--special">
                    {upcomingHours.map((h) => (
                      <div key={h.date} className="timetable__row">
                        <dt>{formatDate(h.date, lang, { weekday: "long", day: "numeric", month: "long" })}</dt>
                        <dd>{h.hours[lang]}</dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p className="special-hours__empty">{t.visit.special.empty}</p>
                )}
              </div>
              </>
              )}
            </div>

            <div className="visit__card">
              <div className="ticket">
                <div className="ticket__stamp">
                  <Image
                    src="/images/briefmarke-solothurn.jpg"
                    alt={t.visit.stampAlt}
                    width={425}
                    height={475}
                    sizes="180px"
                  />
                </div>
                <p className="ticket__label">{t.visit.addressLabel}</p>
                <address className="ticket__address">
                  {site.name}
                  <br />
                  {site.address.street}
                  <br />
                  {site.address.zip} {site.address.city}
                </address>
                <a href={site.mapsUrl} className="btn btn--red btn--block" target="_blank" rel="noopener noreferrer">
                  <Pin className="btn__icon" /> {t.visit.maps}
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- VERANTWORTUNG ---------- */}
        <section className="section paper paper--alt" id="nachhaltigkeit">
          <div className="container care">
            <div className="care__intro">
              <p className="eyebrow">{t.care.eyebrow}</p>
              <h2 className="section-title">{t.care.title}</h2>
              <p className="section-lead">{t.care.lead}</p>
            </div>
            <ul className="care__grid">
              {t.care.items.map((c, i) => (
                <li key={c.t} className="care__card">
                  <span className="care__no">{String(i + 1).padStart(2, "0")}</span>
                  <h3>{c.t}</h3>
                  <p>{c.d}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ---------- TEAM ---------- */}
        <section className="team" id="team">
          <Image
            src="/images/ort/lounge.jpg"
            alt=""
            fill
            sizes="100vw"
            className="team__bg"
          />
          <div className="container team__inner">
            <p className="eyebrow eyebrow--light">{t.team.eyebrow}</p>
            <h2 className="team__title">{t.team.title}</h2>
            <p className="team__text">{t.team.text}</p>
            <p className="team__quote">{t.team.quote}</p>
          </div>
        </section>

        {/* ---------- FAQ ---------- */}
        <section className="section paper" id="faq">
          <div className="container faq">
            <header className="section-head">
              <p className="eyebrow">{t.faq.eyebrow}</p>
              <h2 className="section-title">{t.faq.title}</h2>
            </header>
            <div className="faq__list">
              {(over ? t.faq.items.slice(1) : t.faq.items).map((f) => (
                <details key={f.q} className="faq__item">
                  <summary className="faq__q">{f.q}</summary>
                  <p className="faq__a">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- PRESSE ---------- */}
        {press.length > 0 && (
          <section className="section paper paper--alt" id="presse">
            <div className="container">
              <header className="section-head">
                <p className="eyebrow">{t.press.eyebrow}</p>
                <h2 className="section-title">{t.press.title}</h2>
                <p className="section-lead">{t.press.lead}</p>
              </header>
              <ul className="press">
                {press.map((p) => (
                  <li key={p.url} className="press-card">
                    <p className="press-card__meta">
                      <span className="press-card__type">{t.press.types[p.type]}</span>
                      <span className="press-card__outlet">{p.outlet}</span>
                      <time dateTime={p.date}>
                        {formatDate(p.date, lang, { day: "numeric", month: "long", year: "numeric" })}
                      </time>
                    </p>
                    {lang !== "de" && <p className="press-card__orig">{t.press.original}</p>}
                    <h3 className="press-card__title" lang="de">
                      «{p.title}»
                    </h3>
                    <p className="press-card__teaser">{p.teaser[lang]}</p>
                    <p className="press-card__foot">
                      <a href={p.url} className="press-card__link" target="_blank" rel="noopener noreferrer">
                        {t.press.read} <Arrow className="btn__icon" />
                      </a>
                      {p.author && (
                        <span className="press-card__author">
                          {t.press.by} {p.author}
                        </span>
                      )}
                      {p.paywall && <span className="press-card__paywall">{t.press.paywall}</span>}
                    </p>
                  </li>
                ))}
              </ul>
              <p className="menu-note">
                <Mail className="menu-note__icon" />
                <span>
                  {t.press.contact} <a href={`mailto:${site.email}`}>{site.email}</a>
                </span>
              </p>
            </div>
          </section>
        )}

        {/* ---------- KONTAKT ---------- */}
        <section className="section paper" id="kontakt">
          <div className="container">
            <div className="envelope">
              <div className="envelope__inner">
                <div className="envelope__copy">
                  <p className="eyebrow">{t.contact.eyebrow}</p>
                  <h2 className="section-title">{t.contact.title}</h2>
                  <p className="section-lead">{t.contact.lead}</p>
                  <div className="contact-links">
                    <a className="contact-link" href={`mailto:${site.email}`}>
                      <span className="contact-link__icon"><Mail /></span>
                      <span>
                        <span className="contact-link__label">{t.contact.email}</span>
                        <span className="contact-link__value">{site.email}</span>
                      </span>
                    </a>
                    <a className="contact-link" href={site.instagram} target="_blank" rel="noopener noreferrer">
                      <span className="contact-link__icon"><Instagram /></span>
                      <span>
                        <span className="contact-link__label">Instagram</span>
                        <span className="contact-link__value">{site.instagramHandle}</span>
                      </span>
                    </a>
                    <a className="contact-link" href={site.googleReviewUrl} target="_blank" rel="noopener noreferrer">
                      <span className="contact-link__icon"><Star /></span>
                      <span>
                        <span className="contact-link__label">Google</span>
                        <span className="contact-link__value">{t.contact.review}</span>
                      </span>
                    </a>
                  </div>
                </div>
                <div className="envelope__address" aria-hidden="true">
                  <Image
                    src="/images/logo-stempel.png"
                    alt=""
                    width={150}
                    height={150}
                    className="envelope__logo"
                  />
                  <p className="envelope__airmail">{t.contact.airmail}</p>
                  <div className="envelope__lines">
                    {t.contact.lines.map((l) => (
                      <span key={l}>{l}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <PromoPopup t={t.promo} />
      <GroupBar href={mailto} label={over ? t.offseason.cta : t.reservation.cta} />

      <footer className="footer">
        <div className="airmail-bar" aria-hidden="true" />
        <div className="container footer__grid">
          <div className="footer__brand">
            <Image src="/images/logo-stempel.png" alt={t.footer.logoAlt} width={84} height={84} />
            <div>
              <p className="footer__claim">{t.claim}</p>
              <p className="footer__small">{t.tagline}</p>
            </div>
          </div>
          <div className="footer__col">
            <p className="footer__heading">{t.footer.visit}</p>
            <p>{site.address.street}<br />{site.address.zip} {site.address.city}</p>
            <p>{t.footer.season}<br />{t.footer.daily}</p>
            {!over && <p className="footer__hours">
              {openingHours.map((o) => (
                <span key={o.days.join()}>
                  {o.label[lang]}: {o.slots.map(([a, b]) => `${a}–${b}`).join(", ")}
                  <br />
                </span>
              ))}
            </p>}
          </div>
          <div className="footer__col">
            <p className="footer__heading">{t.footer.contact}</p>
            <p>
              <a href={`mailto:${site.email}`}>{site.email}</a>
              <br />
              <a href={site.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>
              {press.length > 0 && (
                <>
                  <br />
                  <a href="#presse">{t.footer.press}</a>
                </>
              )}
            </p>
            <ul className="footer__langs" aria-label={t.nav.language}>
              {languages.map((l) => (
                <li key={l.code}>
                  <a
                    href={l.href}
                    hrefLang={l.hrefLang}
                    lang={l.hrefLang}
                    aria-current={l.code === lang ? "page" : undefined}
                  >
                    {l.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="container">
          <details className="legal" id="impressum">
            <summary>{t.footer.legal}</summary>
            <div className="legal__body">
              <div>
                <h3>{t.footer.imprint}</h3>
                <p>
                  {site.name}
                  <br />
                  {site.address.street}, {site.address.zip} {site.address.city}
                  <br />
                  {t.footer.emailLabel}: <a href={`mailto:${site.email}`}>{site.email}</a>
                </p>
              </div>
              <div>
                <h3>{t.footer.privacy}</h3>
                <p>{t.footer.privacyText}</p>
              </div>
            </div>
          </details>
        </div>

        <div className="container footer__bottom">
          <p>© {new Date().getFullYear()} {site.name}</p>
          <p>
            {t.footer.credit}{" "}
            <a href="https://webnova.ch" target="_blank" rel="noopener noreferrer">
              Webnova
            </a>
          </p>
        </div>
      </footer>
    </>
  );
}
