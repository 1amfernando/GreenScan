# se_patch.py <worktree> [ohne=schrift,leiste,breite,form,umbruch,menue,scanner,reiter,zahlen,karte,lina,atelier] — der Senioren-Modus hält, was er verspricht (v33.NEUT)
import io, sys
W=sys.argv[1].rstrip('/')+'/'; ohne=set((sys.argv[2].split('=')[1] if len(sys.argv)>2 else '').split(','))
P='index.html'; t=io.open(W+P,encoding='utf-8').read()
def eins(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:90]); t=t.replace(a,b)
eins("""   Bedien-Elemente. App nutzt px-Schriften → KEIN globaler Font-Scale (würde inkonsistent
   skalieren, wurde früher entfernt); stattdessen kuratierte, layout-schonende Overrides. */
body.senior{ --muted:#454545; --base-font:18px; }
""","""   Bedien-Elemente. */
body.senior{ --muted:#454545; --base-font:18px; }
"""+("" if 'schrift' in ohne else """/* v33.NEUT: „Grössere Schrift" stand in den Einstellungen, gewachsen ist sie fast nirgends (1 von 561 Textstellen). Bis v31 hatte jede Stelle ihre eigene Pixelzahl; seit die
   Schriften an acht Grössen hängen, genügt es, diese acht zu heben. Kleines wächst damit am stärksten, Überschriften kaum. */
body.senior{ --fs-xs:12px; --fs-sm:14px; --fs-md:16px; --fs-lg:18px; --fs-xl:22px; --fs-2xl:26px; --fs-3xl:30px; --fs-4xl:34px; }
""")+("" if 'leiste' in ohne else """body.senior .tl, body.senior .tab.tab-center .tl, body.senior .tab-badge{ font-size:12px; letter-spacing:0; }
"""))
neu="body.senior button, body.senior .settings-row{ min-height:48px; }\n"
if 'breite' not in ohne: neu+="""/* v33.NEUT: Eine Taste, die nur ein Zeichen trägt, wächst in BEIDE Richtungen. Nur höher gemacht, wurde aus dem Kästchen zum Abhaken ein Schlitz (24×48) und aus jedem runden Knopf ein Ei.
   Nicht für alle Tasten: ein fester Wert ersetzt in einer Zeile die natürliche Mindestbreite, und „🚫 Pestizid-frei" wurde schmaler als sein Text. */
body.senior button[style*="border-radius:50%"], body.senior .modal-close-btn, body.senior .sr-topbtn, body.senior .sr2-zurueck-x, body.senior .gs-dp-kal, body.senior .gs-nc-ghost, body.senior .gs-kal-nav, body.senior .gs-kal-box, body.senior .gs-kal-hin,
body.senior .due-card-check, body.senior .due-card-btn, body.senior .gs-mw-x, body.senior button[onclick^=\"gsErnteAdd\"], body.senior #mkt-inbox-btn{ min-width:48px; }
"""
if 'form' not in ohne: neu+="""body.senior .ib, body.senior .menu-btn{ width:44px; height:44px; min-width:44px; min-height:44px; }   /* drei davon stehen neben dem Namen der App */
body.senior .gs-dp-box, body.senior .gs-nc-check{ width:40px; height:40px; min-width:40px; min-height:40px; }
body.senior .gs-wdot, body.senior .gs-wstack-pause{ min-width:24px; min-height:24px; }   /* die Punkte unter den Karten bleiben Punkte */
"""
if 'umbruch' not in ohne: neu+="""body.senior .sp-name, body.senior .sp-lat, body.senior .gs-eg-txt b, body.senior .gs-eg-txt i, body.senior .gs-dp-title, body.senior .gs-dp-sub, body.senior .gs-dp-kal-heute-txt{ white-space:normal; overflow-wrap:anywhere; -webkit-hyphens:auto; hyphens:auto; }   /* lieber zwei Zeilen als ein abgeschnittener Name oder eine halbe Aufgabe; „Frühlingsknollenblätterpilz" ist auch allein zu lang */
body.senior .gs-dp-row:not(.gs-dp-done){ max-height:180px; }
body.senior .gs-dp-kal-heute{ flex-wrap:wrap; }
body.senior .gs-dp-kal-heute-lbl{ flex:1; }
body.senior .gs-dp-kal-heute-txt{ order:1; flex:1 1 100%; }
"""
if 'scanner' not in ohne: neu+="body.senior .scan-sidebtn-lbl{ font-size:12px; letter-spacing:0; }\n"
if 'reiter' not in ohne: neu+="body.senior #favs-subtabs button{ padding-left:4px !important; padding-right:4px !important; }   /* „Wohnung\" und „Garten\" nebeneinander, auch bei 320 px */\n"
if 'menue' not in ohne: neu+="body.senior .menu-grid{ grid-template-columns:repeat(3,minmax(0,1fr)); }\n"
if 'zahlen' not in ohne: neu+="body.senior .stats-grid{ grid-template-columns:repeat(2,minmax(0,1fr)); }\n"
if 'karte' not in ohne: neu+="""/* Infokarte, Kartei und Atelier rechnen in eigenen festen Grössen. Sie wachsen hier mit, sonst bliebe ausgerechnet der Text über eine Art klein. */
body.senior .ak .dsec p, body.senior .ak-liste dd, body.senior .ak-zahlen dd, body.senior .ak-haupt{ font-size:17px; }
body.senior .ak .dsec h3, body.senior .ak-aehnlich h3{ font-size:20px; }
body.senior .ak-lat{ font-size:clamp(12px,calc((min(100vw,720px) - 36px)/var(--em)),16px); }
body.senior .ak-kx, body.senior .ak .gs-pilz-satz, body.senior .ak-3d, body.senior .ak p.ak-wenig, body.senior .ak .dsec p.ak-wenig{ font-size:15px; }
body.senior .ak-foto>div, body.senior .ak-foto>a, body.senior .ak-meins{ font-size:12px !important; }
body.senior .gs-kartei-zeile, body.senior .gs-kartei-zeile button{ font-size:15px; }
body.senior .gs-kk-name{ font-size:clamp(15px,calc((100cqi - 24px)/(var(--w)*.56)),21px); }
"""
if 'lina' not in ohne: neu+="@media (max-width:359px){ body.senior .gs-lina-kopf>div[aria-hidden]{ display:none; } }   /* auf dem schmalsten Telefon stehen dafür „Verlauf\" und „Neu\" ganz da */\n"
if 'atelier' not in ohne: neu+="""body.senior #gs-atelier .ga-satz{ font-size:18px; }
body.senior #gs-atelier .ga-mpunkt{ font-size:17px; }
body.senior #gs-atelier .ga-mehr, body.senior #gs-atelier .ga-sag, body.senior #gs-atelier .ga-mabsatz, body.senior #gs-atelier .ga-knopf{ font-size:16px; }
body.senior #gs-atelier .ga-hinweis, body.senior #gs-atelier .ga-name, body.senior #gs-atelier .ga-mpunkt small{ font-size:15px; }
body.senior #gs-atelier .ga-chip>span, body.senior #gs-atelier .ga-zahl, body.senior #gs-atelier .ga-gruppe>legend, body.senior #gs-atelier .ga-gruppe>label{ font-size:14px; }
body.senior #gs-atelier .ga-pfad, body.senior #gs-atelier .ga-zeile, body.senior #gs-atelier .ga-mass{ font-size:12px; }
body.senior #gs-atelier .ga-teil, body.senior #gs-atelier .ga-rund{ min-height:44px; }   /* der Punkt sitzt genau auf dem Teil, die runden Tasten bleiben rund */
"""
eins("body.senior button, body.senior .settings-row{ min-height:48px; }\n",neu)
io.open(W+P,'w',encoding='utf-8').write(t); print('ok ohne', sorted(x for x in ohne if x) or '-')
