// Lynego Plomberie : module de réservation, défilement fluide et animations
// liées au défilement. Sans JavaScript ou avec « réduire les animations »,
// tout reste visible et le formulaire s'envoie normalement.
(() => {
    const config = window.LYNEGO || {};
    const html = document.documentElement;
    const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const $ = (sel, racine = document) => racine.querySelector(sel);
    const $$ = (sel, racine = document) => [...racine.querySelectorAll(sel)];
    const { gsap, ScrollTrigger, SplitText, Lenis } = window;
    const anime = !calme && Boolean(gsap && ScrollTrigger);

    if (anime) window.LYNEGO_PRET = true;
    else html.classList.remove('anime');

    /* ─── En-tête, menu, barre mobile ─────────────────────────────── */

    const entete = $('[data-entete]');
    const barre = $('[data-barre]');
    const burger = $('[data-burger]');
    const menu = $('[data-menu]');
    const resa = $('[data-resa]');
    let resaVisible = false;
    let dernierY = window.scrollY;

    const surDefilement = () => {
        const y = window.scrollY;
        entete?.classList.toggle('est-compacte', y > 24);
        if (!menu?.classList.contains('est-ouvert')) {
            if (y > dernierY + 6 && y > 400) entete?.classList.add('est-cachee');
            if (y < dernierY - 6 || y < 120) entete?.classList.remove('est-cachee');
        }
        barre?.classList.toggle('est-visible', y > 480 && !resaVisible);
        dernierY = y;
    };
    window.addEventListener('scroll', surDefilement, { passive: true });

    // La barre « Réserver / Appeler » s'efface quand le module est à l'écran.
    if (resa && 'IntersectionObserver' in window) {
        new IntersectionObserver(([e]) => { resaVisible = e.isIntersecting; surDefilement(); }, { threshold: 0.25 }).observe(resa);
    }
    surDefilement();

    const fermerMenu = () => {
        menu?.classList.remove('est-ouvert');
        burger?.setAttribute('aria-expanded', 'false');
    };
    burger?.addEventListener('click', () => {
        const ouvert = menu.classList.toggle('est-ouvert');
        burger.setAttribute('aria-expanded', String(ouvert));
        entete?.classList.remove('est-cachee');
    });

    if ('IntersectionObserver' in window) {
        const liens = new Map($$('a[href^="#"]', menu).map((a) => [a.getAttribute('href').slice(1), a]));
        const obs = new IntersectionObserver((entrees) => {
            entrees.forEach((e) => {
                if (!e.isIntersecting) return;
                liens.forEach((a) => a.classList.remove('est-actif'));
                liens.get(e.target.id)?.classList.add('est-actif');
            });
        }, { rootMargin: '-45% 0px -50% 0px' });
        liens.forEach((_, id) => { const s = document.getElementById(id); if (s) obs.observe(s); });
    }

    /* ─── Défilement fluide et ancres ─────────────────────────────── */

    let lenis = null;
    if (anime && Lenis) {
        lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add((t) => lenis.raf(t * 1000));
        gsap.ticker.lagSmoothing(0);
    }
    const allerA = (cible) => {
        const decalage = (entete?.offsetHeight || 0) + 16;
        if (lenis) lenis.scrollTo(cible, { offset: -decalage, duration: 1.4 });
        else window.scrollTo({ top: cible.getBoundingClientRect().top + window.scrollY - decalage, behavior: calme ? 'auto' : 'smooth' });
    };
    $$('a[href^="#"]').forEach((lien) => lien.addEventListener('click', (e) => {
        const id = lien.getAttribute('href');
        const cible = id.length > 1 && document.querySelector(id);
        fermerMenu();
        if (!cible) return;
        e.preventDefault();
        allerA(cible);
        history.replaceState(null, '', id);
    }));

    /* ─── Module de réservation, étape par étape ──────────────────── */

    const form = $('[data-resa-form]');
    if (resa && form) {
        const panneaux = $$('[data-panneau]', form);
        const pistes = $('[data-resa-pistes]', form);
        const num = $('[data-resa-num]', resa);
        const barreResa = $('[data-resa-barre]', resa);
        const resume = $('[data-resume]', form);
        const champNom = $('#nom', form);
        const champTel = $('#telephone', form);
        const envoyer = $('[data-envoyer]', form);
        let etape = panneaux.find((p) => p.classList.contains('est-actif'))?.dataset.panneau * 1 || 1;

        resa.classList.add('resa--pas-a-pas');

        const choix = (nom) => form.querySelector(`input[name="${nom}"]:checked`);
        const majResume = () => {
            resume.innerHTML = '';
            [choix('type'), choix('moment')].filter(Boolean).forEach((c) => {
                const s = document.createElement('span');
                s.textContent = c.dataset.libelle;
                resume.appendChild(s);
            });
        };

        const montrer = (n, sens = 1) => {
            const avant = panneaux.find((p) => p.dataset.panneau * 1 === etape);
            const apres = panneaux.find((p) => p.dataset.panneau * 1 === n);
            if (!apres || avant === apres) return;
            const hauteurAvant = pistes.offsetHeight;
            avant?.classList.remove('est-actif');
            apres.hidden = false;
            apres.classList.add('est-actif');
            etape = n;
            num.textContent = Math.min(n, 3);
            barreResa.style.width = `${(Math.min(n, 3) / 3) * 100}%`;
            if (n === 3) majResume();
            if (anime) {
                const hauteurApres = pistes.offsetHeight;
                gsap.fromTo(pistes, { height: hauteurAvant }, { height: hauteurApres, duration: 0.55, ease: 'power3.out', clearProps: 'height' });
                gsap.fromTo(apres.children, { opacity: 0, x: 26 * sens }, { opacity: 1, x: 0, duration: 0.55, stagger: 0.04, ease: 'power3.out' });
            }
            // Sur téléphone, on garde le haut du module en vue.
            if (resa.getBoundingClientRect().top < 0) allerA(resa);
        };
        if (etape !== 1) num.textContent = Math.min(etape, 3);

        $$('input[name="type"]', form).forEach((r) => r.addEventListener('change', () => setTimeout(() => montrer(2), 220)));
        $$('input[name="moment"]', form).forEach((r) => r.addEventListener('change', () => setTimeout(() => {
            montrer(3);
            setTimeout(() => champNom.focus({ preventScroll: true }), 450);
        }, 220)));
        $$('[data-retour]', form).forEach((b) => b.addEventListener('click', () => montrer(etape - 1, -1)));
        $('[data-recommencer]', form)?.addEventListener('click', () => {
            form.reset();
            $$('.erreur', form).forEach((e) => e.remove());
            montrer(1, -1);
            panneaux.find((p) => p.dataset.panneau === '4').hidden = true;
        });

        champTel.addEventListener('input', () => {
            if (champTel.value.startsWith('+')) return;
            champTel.value = champTel.value.replace(/\D/g, '').slice(0, 10).replace(/(\d{2})(?=\d)/g, '$1 ');
        });
        const signaler = (champ, message) => {
            const bloc = champ.closest('.champ');
            bloc.classList.add('a-erreur');
            let p = $('.erreur', bloc);
            if (!p) { p = document.createElement('p'); p.className = 'erreur'; bloc.appendChild(p); }
            p.textContent = message;
        };
        const effacer = (champ) => {
            const bloc = champ.closest('.champ');
            bloc?.classList.remove('a-erreur');
            bloc && $('.erreur', bloc)?.remove();
        };
        [champNom, champTel].forEach((c) => c.addEventListener('input', () => effacer(c)));

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!choix('type')) return montrer(1, -1);
            if (!choix('moment')) return montrer(2, -1);
            let ok = true;
            if (!champNom.value.trim()) { signaler(champNom, 'Indiquez votre nom.'); ok = false; }
            if (!/^(\+33|0)[1-9]\d{8}$/.test(champTel.value.replace(/[\s.\-]/g, ''))) { signaler(champTel, 'Indiquez un numéro valide, par exemple 06 12 34 56 78.'); ok = false; }
            if (!ok) return;

            const d = new FormData(form);

            // Version en ligne sans serveur : la demande part sur WhatsApp, déjà rédigée.
            if (config.statique) {
                const lignes = [
                    `Bonjour Lynego Plomberie, je souhaite réserver une intervention.`,
                    `Besoin : ${choix('type').dataset.libelle}`,
                    `Quand : ${choix('moment').dataset.libelle}`,
                    `Nom : ${d.get('nom')}`,
                    `Téléphone : ${d.get('telephone')}`,
                    d.get('commune') ? `Commune : ${d.get('commune')}` : '',
                    d.get('message') ? `Détail : ${d.get('message')}` : '',
                ].filter(Boolean);
                window.open(`https://wa.me/${config.whatsapp}?text=${encodeURIComponent(lignes.join('\n'))}`, '_blank', 'noopener');
                return montrer(4);
            }

            envoyer.disabled = true;
            try {
                const reponse = await fetch(form.action, { method: 'POST', body: d, headers: { Accept: 'application/json' } });
                if (reponse.ok) return montrer(4);
                if (reponse.status === 422) {
                    const { errors = {} } = await reponse.json();
                    Object.entries(errors).forEach(([nom, messages]) => {
                        const champ = form.querySelector(`[name="${nom}"]`);
                        if (champ?.closest('.champ')) signaler(champ, messages[0]);
                    });
                    return;
                }
                form.submit();
            } catch {
                form.submit();
            } finally {
                envoyer.disabled = false;
            }
        });
    }

    /* ─── Heure en direct dans le module ──────────────────────────── */

    const heure = $('[data-heure]');
    const majHeure = () => {
        if (heure) heure.textContent = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
    };
    majHeure();
    setInterval(majHeure, 30000);

    /* ─── Carrousel d'avis ────────────────────────────────────────── */

    const carrousel = $('[data-carrousel]');
    if (carrousel) {
        const piste = $('[data-piste]', carrousel);
        const avance = $('[data-avancement]', carrousel);
        const pas = () => (piste.firstElementChild?.getBoundingClientRect().width || 360) + 18;
        const majBarre = () => {
            const part = Math.min(1, piste.clientWidth / piste.scrollWidth);
            const max = piste.scrollWidth - piste.clientWidth;
            const p = max > 0 ? piste.scrollLeft / max : 0;
            avance.style.width = `${part * 100}%`;
            avance.style.transform = `translateX(${p * ((1 - part) / part) * 100}%)`;
        };
        piste.addEventListener('scroll', majBarre, { passive: true });
        window.addEventListener('resize', majBarre);
        majBarre();
        $('[data-prec]', carrousel).addEventListener('click', () => piste.scrollBy({ left: -pas(), behavior: calme ? 'auto' : 'smooth' }));
        $('[data-suiv]', carrousel).addEventListener('click', () => piste.scrollBy({ left: pas(), behavior: calme ? 'auto' : 'smooth' }));
        piste.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowRight') { e.preventDefault(); piste.scrollBy({ left: pas(), behavior: 'smooth' }); }
            if (e.key === 'ArrowLeft') { e.preventDefault(); piste.scrollBy({ left: -pas(), behavior: 'smooth' }); }
        });
        // À la souris, on attrape la piste et on la fait glisser.
        let prise = null;
        piste.addEventListener('pointerdown', (e) => {
            if (e.pointerType !== 'mouse') return;
            prise = { x: e.clientX, depart: piste.scrollLeft, bouge: false };
        });
        window.addEventListener('pointermove', (e) => {
            if (!prise) return;
            const dx = e.clientX - prise.x;
            if (!prise.bouge && Math.abs(dx) > 5) { prise.bouge = true; piste.classList.add('est-tiree'); }
            if (prise.bouge) piste.scrollLeft = prise.depart - dx;
        });
        window.addEventListener('pointerup', () => {
            if (!prise) return;
            piste.classList.remove('est-tiree');
            prise = null;
        });
    }

    /* ─── Comparateur avant / après ───────────────────────────────── */

    const comparateur = $('[data-comparateur]');
    const curseur = comparateur && $('input[type="range"]', comparateur);
    const barreProgression = $('[data-progression]');
    const etat = $('[data-etat]');
    const placer = (v) => {
        if (!comparateur) return;
        comparateur.style.setProperty('--pos', `${v}%`);
        curseur.value = v;
        if (barreProgression) barreProgression.style.transform = `scaleX(${1 - v / 100})`;
        if (etat) etat.textContent = v > 50 ? 'Avant' : 'Après';
    };
    curseur?.addEventListener('input', () => placer(Number(curseur.value)));
    if (!anime) placer(50);

    /* ─── Questions fréquentes, ouverture en douceur ──────────────── */

    $$('.question').forEach((q) => {
        const reponse = $('.question__reponse', q);
        $('summary', q).addEventListener('click', (e) => {
            if (!anime) return;
            e.preventDefault();
            if (q.open) {
                gsap.to(reponse, {
                    height: 0, duration: 0.45, ease: 'power3.inOut',
                    onComplete: () => { q.open = false; gsap.set(reponse, { clearProps: 'height' }); ScrollTrigger.refresh(); },
                });
            } else {
                q.open = true;
                gsap.fromTo(reponse, { height: 0 }, { height: 'auto', duration: 0.55, ease: 'power3.out', onComplete: () => ScrollTrigger.refresh() });
            }
        });
    });

    if (!anime) return;

    /* ─── Animations ──────────────────────────────────────────────── */

    gsap.registerPlugin(ScrollTrigger);
    if (SplitText) gsap.registerPlugin(SplitText);
    const sortie = 'expo.out';

    const decouperLignes = (el) => {
        gsap.set(el, { opacity: 1 });
        if (!SplitText) return [el];
        return SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'ligne', maskClass: 'ligne-masque' }).lines;
    };

    const lancer = () => {
        // Rideau d'ouverture : le logo apparaît, puis la page se dévoile.
        const rideau = $('[data-rideau]');
        let retard = 0;
        if (rideau && html.classList.contains('rideau-actif')) {
            try { sessionStorage.setItem('lynego-vu', '1'); } catch (e) {}
            lenis?.stop();
            gsap.timeline({ onComplete: () => { html.classList.remove('rideau-actif'); rideau.remove(); lenis?.start(); } })
                .from($('img', rideau), { scale: 0.7, opacity: 0, rotate: -10, duration: 0.9, ease: sortie })
                .from($('.rideau__nom', rideau), { yPercent: 100, opacity: 0, duration: 0.8, ease: sortie }, 0.2)
                .to(rideau, { yPercent: -100, duration: 1.05, ease: 'expo.inOut' }, 1);
            retard = 1.35;
        } else {
            rideau?.remove();
        }

        // Accueil : titre ligne par ligne, puis le module qui monte.
        const debut = gsap.timeline({ delay: retard, defaults: { ease: sortie } });
        const titre = $('[data-a="titre-entree"]');
        if (titre) debut.from(decouperLignes(titre), { yPercent: 110, duration: 1.3, stagger: 0.1 }, 0.1);
        debut.fromTo('[data-a="entree"]', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.1, stagger: 0.08 }, 0.3);
        const module = $('[data-a="module"]');
        if (module) {
            debut.fromTo(module, { opacity: 0, y: 60, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 1.4 }, 0.25);
            debut.fromTo($$('.tuile', module), { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.05 }, 0.6);
        }

        // La grande photo s'ouvre en pleine largeur au défilement.
        const vitrine = $('[data-scene="vitrine"] .vitrine__cadre');
        if (vitrine) {
            gsap.to(vitrine, {
                clipPath: 'inset(0% 0% 0% 0% round 28px)', ease: 'none',
                scrollTrigger: { trigger: vitrine, start: 'top 95%', end: 'top 25%', scrub: true },
            });
        }
        $$('[data-parallaxe]').forEach((img) => {
            gsap.fromTo(img, { yPercent: -6 }, {
                yPercent: 6, ease: 'none',
                scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
            });
        });

        // Cartes qui flottent sur la grande photo, à des vitesses différentes.
        $$('[data-flottant]').forEach((el, i) => {
            const f = parseFloat(el.dataset.flottant);
            const scene = el.closest('.vitrine');
            gsap.fromTo(el, { yPercent: -f }, {
                yPercent: f, ease: 'none',
                scrollTrigger: { trigger: scene, start: 'top bottom', end: 'bottom top', scrub: true },
            });
            gsap.from(el, {
                opacity: 0, scale: 0.9, y: 40, duration: 1.3, delay: i * 0.15, ease: sortie,
                scrollTrigger: { trigger: scene, start: 'top 55%', once: true },
            });
        });

        // Bandeaux de métiers : deux lignes qui glissent en sens inverse.
        $$('.metiers__ligne').forEach((ligne) => {
            const sens = Number(ligne.dataset.sens);
            gsap.fromTo(ligne, { xPercent: sens < 0 ? 0 : -22 }, {
                xPercent: sens < 0 ? -22 : 0, ease: 'none',
                scrollTrigger: { trigger: ligne.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
            });
        });

        // La section claire monte et recouvre le fond sombre.
        const feuille = $('[data-feuille]');
        if (feuille) {
            gsap.fromTo(feuille, { y: 110 }, {
                y: 0, ease: 'none',
                scrollTrigger: { trigger: feuille, start: 'top bottom', end: 'top 45%', scrub: true },
            });
        }

        // Titres de section : les lignes montent de sous leur masque.
        $$('[data-a="titre"]').forEach((el) => {
            gsap.from(decouperLignes(el), {
                yPercent: 110, duration: 1.2, stagger: 0.08, ease: sortie,
                scrollTrigger: { trigger: el, start: 'top 88%', once: true },
            });
        });

        // Blocs simples : apparition par petits groupes.
        gsap.set('[data-a="fondu"]', { y: 34 });
        ScrollTrigger.batch('[data-a="fondu"]', {
            start: 'top 90%', once: true,
            onEnter: (lot) => gsap.to(lot, { opacity: 1, y: 0, duration: 1.1, stagger: 0.09, ease: 'power3.out' }),
        });

        // Chiffres qui défilent jusqu'à leur valeur.
        $$('[data-compteur]').forEach((el) => {
            const cible = parseFloat(el.dataset.compteur);
            const decimales = parseInt(el.dataset.decimales || '0', 10);
            const valeur = { v: 0 };
            el.textContent = (0).toFixed(decimales).replace('.', ',');
            gsap.to(valeur, {
                v: cible, duration: 1.8, ease: 'power2.out',
                scrollTrigger: { trigger: el, start: 'top 92%', once: true },
                onUpdate: () => { el.textContent = valeur.v.toFixed(decimales).replace('.', ','); },
            });
        });

        // Cartes de savoir-faire : chacune recule quand la suivante la recouvre.
        const cartes = $$('[data-pile] .carte');
        cartes.forEach((carte, i) => {
            const suivante = cartes[i + 1];
            if (suivante) {
                gsap.to(carte, {
                    scale: 0.92, '--voile': 0.45, ease: 'none',
                    scrollTrigger: { trigger: suivante, start: 'top bottom', end: 'top 30%', scrub: true },
                });
            }
            const visuel = $('.carte__visuel img, .carte__grand', carte);
            if (visuel) {
                gsap.from(visuel, { scale: 1.2, duration: 1.6, ease: sortie, scrollTrigger: { trigger: carte, start: 'top 80%', once: true } });
            }
        });

        // Avant / après : le défilement fait glisser le curseur.
        const scene = $('[data-scene="avant-apres"]');
        if (scene && comparateur) {
            placer(100);
            const piloter = { pos: 100 };
            const suivre = () => placer(Math.round(piloter.pos * 10) / 10);
            const mm = gsap.matchMedia();
            mm.add('(min-width: 1081px)', () => {
                gsap.to(piloter, {
                    pos: 0, ease: 'none', onUpdate: suivre,
                    scrollTrigger: { trigger: scene, pin: $('.avant-apres__epingle', scene), start: 'top top', end: '+=130%', scrub: 0.6 },
                });
            });
            mm.add('(max-width: 1080px)', () => {
                gsap.to(piloter, {
                    pos: 0, ease: 'none', onUpdate: suivre,
                    scrollTrigger: { trigger: comparateur, start: 'top 75%', end: 'bottom 35%', scrub: 0.6 },
                });
            });
        }

        // Grand avis : les mots s'allument au fil de la lecture.
        $$('[data-a="mots"]').forEach((el) => {
            gsap.set(el, { opacity: 1 });
            const mots = SplitText ? SplitText.create(el, { type: 'words' }).words : [el];
            gsap.fromTo(mots, { opacity: 0.14 }, {
                opacity: 1, stagger: 0.06, ease: 'none',
                scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 50%', scrub: true },
            });
        });

        // Communes : les pastilles arrivent une à une.
        $$('[data-liste]').forEach((liste) => {
            gsap.fromTo($$('li', liste), { opacity: 0, y: 20, scale: 0.94 }, {
                opacity: 1, y: 0, scale: 1, duration: 0.8, stagger: 0.04, ease: 'back.out(1.6)',
                scrollTrigger: { trigger: liste, start: 'top 85%', once: true },
            });
        });

        // Le nom géant remonte en bas de page.
        const geant = $('[data-a="geant"]');
        if (geant) {
            gsap.fromTo(geant, { yPercent: 55 }, {
                yPercent: 0, ease: 'none',
                scrollTrigger: { trigger: geant.parentElement, start: 'top bottom', end: 'bottom bottom', scrub: true },
            });
        }

        ScrollTrigger.refresh();
    };

    // Les lignes ne se découpent bien qu'une fois les polices chargées.
    (document.fonts?.ready || Promise.resolve()).then(lancer);
    window.addEventListener('load', () => ScrollTrigger.refresh());
})();
