#!/usr/bin/env python3
# schlank.py — nimmt Kommentare und Einrueckung aus den Inline-Skripten und Stilen einer HTML-Datei.
#   python3 scripts/schlank.py QUELLE ZIEL        (bau.py ruft schlank() fuer dist/index.html)
# Nur Standardbibliothek, ab Python 3.8. Kein Minifier: kein Name, kein Token aendert sich.
#
# Entfernt wird NUR: Kommentare in JS und CSS, Leerraum am Zeilenanfang und am Zeilenende (auch im Code
# zwischen ${ und }, nie im Text eines Templates). Jeder Zeilenumbruch bleibt, auch der im Kommentar:
# Zeile n der Ausgabe ist Zeile n der Quelle. Fehlerberichte zeigen auf die richtige Zeile (die Spalte
# aendert sich), und die automatische Semikolon-Regel sieht dasselbe. Der Wert einer Custom Property
# (--name: …) bleibt, wie er ist: getPropertyValue gibt ihn roh heraus.
# Lizenzkommentare bleiben (/*!, @license, @preserve, Copyright). Alles ausserhalb der Bloecke bleibt bytegleich.
#
# „/" ist Division oder der Anfang eines regulaeren Ausdrucks; das haengt an der Klammer davor. Dafuer
# laeuft ein Klammerstapel mit. Ist eine Stelle nicht sicher zu entscheiden, bleibt der GANZE Block, wie er
# ist, und der Bericht nennt Zeile und Grund. Pruefstand: scripts/auslieferung_check.js (Fall „schlank").
import re
import sys


class Unsicher(Exception):
    def __init__(self, grund, pos):
        Exception.__init__(self, grund)
        self.grund, self.pos = grund, pos


LIZENZ = re.compile(r'\A/[*/]!|@license|@preserve|copyright', re.I)
UMBRUCH = re.compile('\r\n|[\n\r\u2028\u2029]')

# ── JavaScript ──────────────────────────────────────────────────────────────
_NL = '\n\r\u2028\u2029'
_WS = ' \t\x0b\x0c\u00a0\ufeff\u1680\u2000-\u200a\u202f\u205f\u3000'
JS = re.compile(
    '([' + _WS + ']+)'                                                                     # 1 Leerraum
    '|((?:\r\n|[' + _NL + '])+)'                                                           # 2 Zeilenumbruch
    '|(#?(?:[^\\W\\d]|[$\u200c\u200d]|\\\\u[0-9a-fA-F]{4}|\\\\u\\{[0-9a-fA-F]+\\})'
    '(?:[\\w$\u200c\u200d]|\\\\u[0-9a-fA-F]{4}|\\\\u\\{[0-9a-fA-F]+\\})*)'                 # 3 Name
    '|(0[xXbBoO][0-9a-fA-F_]+n?|(?:[0-9][0-9_]*\\.?[0-9_]*|\\.[0-9][0-9_]*)(?:[eE][+-]?[0-9][0-9_]*)?n?)'   # 4 Zahl
    "|('[^'\\\\\n\r]*(?:\\\\(?:\r\n|[\\s\\S])[^'\\\\\n\r]*)*'"
    '|"[^"\\\\\n\r]*(?:\\\\(?:\r\n|[\\s\\S])[^"\\\\\n\r]*)*")'                             # 5 Zeichenkette
    '|(//[^' + _NL + ']*)'                                                                 # 6 Zeilenkommentar
    '|(/\\*[\\s\\S]*?\\*/)'                                                                # 7 Blockkommentar
    '|(=>|\\+\\+|--|\\?\\?|\\?\\.(?![0-9])|\\.\\.\\.|[{}()\\[\\];,<>=!&|+\\-*%^~?:./`])')   # 8 Zeichen
REGEX = re.compile(
    '/(?![*/])(?:[^\\\\/\\[' + _NL + ']|\\\\[^' + _NL + ']|\\[(?:[^\\]\\\\' + _NL + ']|\\\\[^' + _NL + '])*\\])+/[\\w$]*')
TEMPLATE = re.compile('[^`\\\\$]*(?:(?:\\\\[\\s\\S]|\\$(?!\\{))[^`\\\\$]*)*(`|\\$\\{)')

# Nach diesen Woertern beginnt ein Ausdruck („/" ist dann ein regulaerer Ausdruck) …
VOR_AUSDRUCK = frozenset(('return typeof case do else in instanceof new void delete throw extends default import export '
                          'const var break continue debugger if while for with switch catch try finally function class').split())
VOR_ANWEISUNG = frozenset(('else', 'do', 'try', 'finally'))
# … und nach diesen kommt es darauf an, ob sie hier ein Schluesselwort oder ein Name sind.
UNKLAR = frozenset(('await', 'yield', 'of', 'let'))
ENDET_AM_UMBRUCH = frozenset(('return', 'break', 'continue', 'debugger', 'yield'))
BINDET = frozenset(('var', 'let', 'const'))
# Neben diesen Zeichen waechst nichts zusammen. Ueberall sonst bleibt fuer den Kommentar ein Leerzeichen.
TRENNT = frozenset('()[]{},;')


def js_schlank(t):
    aus = []
    vor = ''            # letztes ausgegebenes Zeichen
    leer = ''           # Leerraum, der noch auf sein Token wartet (am Zeilenende faellt er weg)
    komm = False        # seit dem letzten Token fiel ein Kommentar weg
    anfang = False      # die Ausgabe steht am Zeilenanfang
    # Das letzte Token: sein Text, ob danach „/" eine Division ist (1 ja, 0 nein, -1 unklar), ob danach
    # eine Anweisung beginnt, und ob seither ein Umbruch kam.
    p, wert, satz, umbruch = '', 0, True, True
    klammer = ''        # Art der zuletzt geschlossenen runden Klammer
    async_satz = False
    modul = False       # seit import/export kam noch kein Semikolon
    # Rahmen: [Art, offene „?", wartende Klasse, wartende Funktion, im Wert, danach wert, danach satz]
    # Arten: { Block · o Objekt · k Klasse · ( · [ · $ Template-Ausdruck
    r = ['{', 0, '', '', False, 0, True]
    stapel = []
    pos, ende = 0, len(t)
    lies = JS.match
    while pos < ende:
        m = lies(t, pos)
        if m is None:
            raise Unsicher('unlesbares Zeichen ' + ascii(t[pos]), pos)
        g, stueck, start = m.lastindex, m.group(), pos
        pos = m.end()
        if g == 1:
            leer += stueck
            continue
        if g == 2:
            aus.append(stueck)
            leer, komm, anfang, umbruch = '', False, True, True
            continue
        if g == 6 or g == 7:
            if LIZENZ.search(stueck):
                if leer and not anfang:
                    aus.append(leer)
                aus.append(stueck)
                vor, leer, komm, anfang = stueck[-1], '', False, False
                if UMBRUCH.search(stueck):
                    umbruch = True
                continue
            zeilen = ''.join(UMBRUCH.findall(stueck)) if g == 7 else ''
            if zeilen:
                aus.append(zeilen)
                leer, komm, anfang, umbruch = '', False, True, True
            else:
                komm = True
            continue

        # ── ein Token ──
        # Beginnt hier eine Anweisung? Auch ohne Semikolon: nach einem Umbruch, wenn es davor zu Ende sein kann.
        neu = satz or (umbruch and (wert != 0 or p in ENDET_AM_UMBRUCH))
        art = r[0]
        if g == 3:
            if art == 'k' and r[4] and umbruch and wert != 0 and stueck not in ('in', 'instanceof'):
                r[4] = False                                   # neues Feld ohne Semikolon davor
            if p == '.' or p == '?.' or ((art == 'o' or art == 'k') and not r[4]):
                p, wert, satz = ('static' if stueck == 'static' and art == 'k' else 'name'), 1, False   # Eigenschaft
            elif stueck in VOR_AUSDRUCK:
                if stueck == 'function' or stueck == 'class':
                    dekl = async_satz if (p == 'async' and not umbruch) else (neu or p == 'export' or p == 'default')
                    r[3 if stueck == 'function' else 2] = 'd' if dekl else 'a'
                elif stueck == 'import' or stueck == 'export':
                    modul = True
                p, wert, satz = stueck, 0, stueck in VOR_ANWEISUNG
            elif stueck in UNKLAR:
                if not (stueck == 'await' and p == 'for'):     # for await (
                    p, wert, satz = stueck, -1, False
            else:
                if stueck == 'async':
                    async_satz = neu or p == 'export' or p == 'default'
                    p, wert = 'async', 1
                elif (p == 'break' or p == 'continue') and not umbruch:
                    p, wert = 'marke', -1
                elif p in BINDET or (p == ',' and art == '{'):
                    p, wert = 'bindung', 1                     # „var a" + Umbruch + „/x/": dort endet die Anweisung
                else:
                    p, wert = 'name', 1
                satz = False
        elif g == 4 or g == 5:
            p, wert, satz = 'wert', 1, False
        elif stueck == '(':
            if p == 'if' or p == 'while' or p == 'for' or p == 'with':
                k = 's'
            elif p == 'switch' or p == 'catch':
                k = 'b'
            elif r[3]:
                k, r[3] = r[3], ''
            else:
                k = ''
            stapel.append(r)
            r = ['(', 0, '', '', False, k, False]
            p, wert, satz = '(', 0, False
        elif stueck == ')':
            if art != '(':
                raise Unsicher('Klammer ) ohne Gegenstueck', start)
            klammer = r[5]
            r = stapel.pop()
            p, wert, satz = ')', (0 if klammer == 's' else 1), klammer == 's'
        elif stueck == '{':
            if umbruch and p in UNKLAR and p != 'yield':
                raise Unsicher('Klammer { nach Umbruch hinter ' + p, start)
            danach = None
            if r[2] and p != 'extends':
                neuart, danach = 'k', ((0, True) if r[2] == 'd' else (1, False))
                r[2] = ''
            elif p == ')' and klammer:
                neuart, danach = '{', ((1, False) if klammer == 'a' else (0, True))
            elif p == ')' and (art == 'o' or art == 'k') and not r[4]:
                neuart, danach = '{', (-1, False)              # Methode
            elif p == '=>' or (p == 'static' and art == 'k'):
                neuart, danach = '{', (-1, False)
            elif p == 'catch' or (neu and art == '{'):
                neuart, danach = '{', (0, True)
            elif wert == 1 or (wert == -1 and p not in UNKLAR) or neu:
                raise Unsicher('Klammer { an unerwarteter Stelle', start)
            else:
                neuart, danach = 'o', (1, False)
            stapel.append(r)
            r = [neuart, 0, '', '', False, danach[0], danach[1]]
            p, wert, satz = '{', 0, neuart == '{'
        elif stueck == '}':
            if art == '$':                                     # zurueck in den Text des Templates
                m = TEMPLATE.match(t, pos)
                if m is None:
                    raise Unsicher('Template ohne Ende', start)
                pos = m.end()
                stueck = t[start:pos]
                if m.group(1) == '`':
                    r = stapel.pop()
                    p, wert, satz = 'wert', 1, False
                else:
                    r = ['$', 0, '', '', False, 1, False]
                    p, wert, satz = '${', 0, False
            elif art == '{' or art == 'o' or art == 'k':
                if not stapel:
                    raise Unsicher('Klammer } ohne Gegenstueck', start)
                p, wert, satz = '}', r[5], r[6]
                r = stapel.pop()
            else:
                raise Unsicher('Klammer } ohne Gegenstueck', start)
        elif stueck == '[':
            stapel.append(r)
            r = ['[', 0, '', '', False, 1, False]
            p, wert, satz = '[', 0, False
        elif stueck == ']':
            if art != '[':
                raise Unsicher('Klammer ] ohne Gegenstueck', start)
            r = stapel.pop()
            p, wert, satz = ']', 1, False
        elif stueck == '/':
            if t.startswith('/*', start):
                raise Unsicher('Kommentar ohne Ende', start)
            if wert == -1 or (umbruch and wert == 1 and (p == 'bindung' or modul)):
                raise Unsicher('Division oder regulaerer Ausdruck?', start)
            if wert == 1:
                p, wert, satz = '/', 0, False
            else:
                m = REGEX.match(t, start)
                if m is None:
                    raise Unsicher('regulaerer Ausdruck ohne Ende', start)
                pos, stueck = m.end(), m.group()
                p, wert, satz = 'wert', 1, False
        elif stueck == '`':
            m = TEMPLATE.match(t, pos)
            if m is None:
                raise Unsicher('Template ohne Ende', start)
            pos = m.end()
            stueck = t[start:pos]
            if m.group(1) == '`':
                p, wert, satz = 'wert', 1, False
            else:
                stapel.append(r)
                r = ['$', 0, '', '', False, 1, False]
                p, wert, satz = '${', 0, False
        elif stueck == ';':
            r[1] = 0
            modul = False
            if art == 'k':
                r[4] = False
            p, wert, satz = ';', 0, art == '{'
        elif stueck == ':':
            if r[1]:
                r[1] -= 1
                satz = False
            elif art == 'o':
                r[4] = True
                satz = False
            elif art == '{':                                   # case, default, Sprungmarke
                satz = True
            else:
                raise Unsicher('Doppelpunkt an unerwarteter Stelle', start)
            p, wert = ':', 0
        elif stueck == '++' or stueck == '--':
            if stueck == '--' and umbruch and t.startswith('>', pos):
                raise Unsicher('--> am Zeilenanfang ist in einem Skript ein Kommentar', start)
            if wert == 0 or umbruch:
                wert = -1
            p, satz = stueck, False
        else:
            if stueck == '<' and t.startswith('<!--', start):
                raise Unsicher('<!-- ist in einem Skript ein Kommentar', start)
            if stueck == '?':
                r[1] += 1
            elif stueck == '=' or stueck == '...':
                r[4] = True
            elif stueck == ',' and art == 'o':
                r[4] = False
            p, wert, satz = stueck, 0, False
        umbruch = False

        if leer:
            if not anfang:
                aus.append(leer)
            leer = ''
        elif komm and not anfang and vor and vor not in TRENNT and stueck[0] not in TRENNT:
            aus.append(' ')
        aus.append(stueck)
        vor, komm, anfang = stueck[-1], False, False
    if stapel:
        raise Unsicher('Klammer %s ohne Ende' % {'o': '{', 'k': '{', '$': '${'}.get(r[0], r[0]), ende)
    if leer and not anfang:
        aus.append(leer)
    return ''.join(aus)


# ── CSS ─────────────────────────────────────────────────────────────────────
_ESC = '\\\\(?:[0-9a-fA-F]{1,6}(?:\r\n|[ \t\n\r\x0c])?|[^\n\r\x0c0-9a-fA-F])'
CSS = re.compile(
    '([ \t\x0c]+)'                                                                         # 1 Leerraum
    '|(\r\n|[\n\r])'                                                                       # 2 Zeilenumbruch
    '|((?:/\\*[\\s\\S]*?\\*/)+)'                                                           # 3 Kommentare, dicht an dicht
    "|('[^'\\\\\n\r\x0c]*(?:\\\\(?:\r\n|[\\s\\S])[^'\\\\\n\r\x0c]*)*'"
    '|"[^"\\\\\n\r\x0c]*(?:\\\\(?:\r\n|[\\s\\S])[^"\\\\\n\r\x0c]*)*")'                     # 4 Zeichenkette
    '|((?:[A-Za-z0-9_-]|[^\x00-\x7f]|' + _ESC + ')+)'                                      # 5 Name, Zahl
    '|([^\\\\"\'])')                                                                       # 6 Zeichen
ADRESSE = re.compile('\\([ \t\n\r\x0c]*(?![ \t\n\r\x0c"\'])[^)\\\\]*(?:\\\\[\\s\\S][^)\\\\]*)*\\)')
# Neben diesen Zeichen bedeutet Leerraum in CSS nichts. Sonst schon: „a/**/.b" meint „a.b", nicht „a .b", und
# „1/**/px" ist nicht „1px". Darum bleibt dort kein Leerzeichen stehen, sondern der leere Kommentar.
CSS_TRENNT = frozenset('{};,')
CSS_LEER = frozenset(' \t\n\r\x0c')
CSS_WERT = re.compile('(?:[ \t\n\r\x0c]|/\\*[\\s\\S]*?\\*/)*:')


def css_wert_ende(t, pos):
    """Wo endet der Wert einer Custom Property? Vor dem „;" oder „}" auf gleicher Tiefe."""
    tiefe = 0
    while pos < len(t):
        m = CSS.match(t, pos)
        if m is None:
            raise Unsicher('unlesbares Zeichen ' + ascii(t[pos]), pos)
        z = m.group()
        if m.lastindex == 5 and z.lower() == 'url':
            m = ADRESSE.match(t, m.end()) or m
        elif m.lastindex == 6:
            if z in '([{':
                tiefe += 1
            elif tiefe == 0 and z in ';}':
                break
            elif z in ')]}':
                tiefe -= 1
        pos = m.end()
    return pos


def css_schlank(t):
    aus = []
    vor, leer, anfang = '', '', False
    pos, ende = 0, len(t)
    while pos < ende:
        m = CSS.match(t, pos)
        if m is None:
            raise Unsicher('unlesbares Zeichen ' + ascii(t[pos]), pos)
        g, stueck, start = m.lastindex, m.group(), pos
        pos = m.end()
        if g == 1:
            leer += stueck
            continue
        if g == 2:
            aus.append(stueck)
            leer, anfang = '', True
            continue
        if g == 3 and not LIZENZ.search(stueck):
            zeilen = ''.join(UMBRUCH.findall(stueck))
            if (not aus or anfang or leer or vor in CSS_TRENNT
                    or pos == ende or t[pos] in CSS_TRENNT or t[pos] in CSS_LEER):
                if zeilen:
                    aus.append(zeilen)
                    leer, anfang = '', True
                continue
            stueck = '/*' + zeilen + '*/'
        elif g == 5 and t.startswith('(', pos):
            if '\\' in stueck:
                raise Unsicher('Funktionsname mit Escape', start)
            if stueck.lower() == 'url':
                m = ADRESSE.match(t, pos)
                if m:
                    pos = m.end()
                    stueck = t[start:pos]
        elif g == 5 and stueck.startswith('--') and CSS_WERT.match(t, pos):
            pos = css_wert_ende(t, pos)
            stueck = t[start:pos]
        elif g == 6 and t.startswith('/*', start):
            raise Unsicher('Kommentar ohne Ende', start)
        if leer:
            if not anfang:
                aus.append(leer)
            leer = ''
        aus.append(stueck)
        vor, anfang = ('' if g == 5 else stueck[-1]), False    # „\{" am Namensende trennt nicht
    if leer and not anfang:
        aus.append(leer)
    return ''.join(aus)


# ── HTML ────────────────────────────────────────────────────────────────────
# Leerraum ist hier nur, was HTML so nennt; Pythons „\s" kennt mehr (das geschuetzte Leerzeichen etwa).
_HWS = ' \t\n\r\x0c'
MARKE = re.compile('<!--(?:-?>)?|<(?:[!?]|/(?![A-Za-z]))[^>]*>|<(/?[A-Za-z][^' + _HWS + '/>]*)')
KOMMENTAR_ENDE = re.compile('--!?>')
# Ein Attribut nach dem anderen: 1 Ende des Tags · 2 Name · 3, 4, 6 Wert · 5 Anfuehrung ohne Ende
ATTRIBUT = re.compile('[' + _HWS + '/]*(?:(>)|([^' + _HWS + '/>][^' + _HWS + '/>=]*)(?:[' + _HWS + ']*=[' + _HWS + ']*'
                      '(?:"([^"]*)"|\'([^\']*)\'|(["\'])|([^' + _HWS + '>]*)))?)')
SKRIPT = re.compile('<!--|-->|<(/?)script(?=[' + _HWS + '/>])', re.I)
# Ihr Inhalt ist fuer den Browser Text (noscript, solange JavaScript laeuft): was darin wie ein Tag aussieht, ist keins.
ROHTEXT = frozenset('script style textarea title xmp iframe noembed noframes noscript'.split())


def skript_ende(t, pos):
    """Wo endet das Skript, das bei pos beginnt? Wie der Browser: „<!-- … <script" oeffnet eine Ebene."""
    ebene = 0
    while True:
        m = SKRIPT.search(t, pos)
        if m is None:
            return -1
        pos = m.end()
        if m.group() == '<!--':
            if ebene == 0:
                ebene = 1
            pos = m.start() + 2                                # „<!-->" schliesst sich selbst
        elif m.group() == '-->':
            ebene = 0
        elif m.group(1):
            if ebene < 2:
                return m.start()
            ebene = 1
        elif ebene == 1:
            ebene = 2


def text_ende(name, t, pos):
    m = re.compile('</' + name + '(?=[' + _HWS + '/>])', re.I).search(t, pos)
    return m.start() if m else -1


def attribute(t, pos):
    """(Attribute, Ende des Tags) ab dem Ende des Tagnamens. Bei doppelten zaehlt das erste. Ohne Ende: (None, -1)."""
    attr = {}
    while True:
        m = ATTRIBUT.match(t, pos)
        if m is None or m.group(5):
            return None, -1
        pos = m.end()
        if m.group(1):
            return attr, pos
        attr.setdefault(m.group(2).lower(), m.group(3) or m.group(4) or m.group(6) or '')


def bloecke(t):
    """(Art, Anfang, Ende) der Skripte und Stile, die bearbeitet werden duerfen."""
    pos = 0
    while True:
        m = MARKE.search(t, pos)
        if m is None:
            return
        pos = m.end()
        if m.group(1) is None:
            if m.group() == '<!--':                            # „<!-->", „<!doctype …>" und „<?…>" sind schon zu Ende
                m = KOMMENTAR_ENDE.search(t, pos)
                if m is None:
                    return
                pos = m.end()
            continue
        name = m.group(1).lower()
        attr, pos = attribute(t, pos)
        if attr is None or name == 'plaintext':
            return
        if name not in ROHTEXT:
            continue
        e = skript_ende(t, pos) if name == 'script' else text_ende(name, t, pos)
        if e < 0:
            return
        typ = attr.get('type', '').lower()
        if name == 'script' and (typ == '' or typ.strip(_HWS) in ('text/javascript', 'module')) and 'src' not in attr:
            yield 'script', pos, e
        elif name == 'style' and typ in ('', 'text/css'):
            yield 'style', pos, e
        pos = e


def schlank(text):
    """Gibt (text, bericht) zurueck. bericht: je Block art, zeile, vorher, nachher (Bytes), grund (None = gekuerzt)."""
    aus, bericht, letzte, zeile, gezaehlt = [], [], 0, 1, 0
    for art, a, e in bloecke(text):
        zeile += text.count('\n', gezaehlt, a)
        gezaehlt = a
        alt, grund = text[a:e], None
        try:
            neu = js_schlank(alt) if art == 'script' else css_schlank(alt)
            if UMBRUCH.findall(neu) != UMBRUCH.findall(alt):
                grund = 'Zeilen verschoben'
            else:
                zu = neu + '</' + art + '>'                    # endet der Block fuer den Browser noch am selben Ort?
                if (skript_ende(zu, 0) if art == 'script' else text_ende(art, zu, 0)) != len(neu):
                    grund = 'Ende des Blocks verschoben'
        except Unsicher as u:
            grund = 'Zeile %d: %s' % (zeile + alt.count('\n', 0, u.pos), u.grund)
        if grund:
            neu = alt
        elif neu == alt:
            grund = 'nichts zu entfernen'
        aus.append(text[letzte:a])
        aus.append(neu)
        letzte = e
        bericht.append({'art': art, 'zeile': zeile, 'vorher': len(alt.encode('utf-8')),
                        'nachher': len(neu.encode('utf-8')), 'grund': grund})
    aus.append(text[letzte:])
    return ''.join(aus), bericht


def datei(quelle, ziel):
    """Liest quelle, schreibt ziel, gibt den Bericht zurueck. Geschrieben wird erst, wenn alles gerechnet ist."""
    with open(quelle, encoding='utf-8', newline='') as f:
        text = f.read()
    neu, bericht = schlank(text)
    roh = neu.encode('utf-8')
    with open(ziel, 'wb') as f:
        f.write(roh)
    return bericht


def main(argv):
    if len(argv) != 3:
        print('Aufruf: python3 scripts/schlank.py QUELLE ZIEL', file=sys.stderr)
        return 2
    for b in datei(argv[1], argv[2]):
        print('%s Zeile %d: %d -> %d Bytes%s' % (b['art'], b['zeile'], b['vorher'], b['nachher'],
                                                  ' (unveraendert: ' + b['grund'] + ')' if b['grund'] else ''))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
