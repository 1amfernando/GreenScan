import ch.greenscan.app.Rechte;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;

/**
 * Faehrt {@link Rechte} gegen eine Attrappe von Android (apk_check Q1).
 *
 * Die Attrappe kennt die eine Regel, um die es geht: requestPermissions nimmt
 * EINE Anfrage zur Zeit; eine zweite bekommt sofort ein leeres Ergebnis, ohne
 * dass ein Dialog erscheint (Activity.requestPermissions, mHasCurrentPermissionsRequest).
 */
public class RechteFahrer {
  static final int KAMERA = 71, ORT = 72;

  static final class Android implements Rechte.Rand {
    final HashSet<Integer> erteilt = new HashSet<Integer>();
    final List<Integer> dialoge = new ArrayList<Integer>();
    int offen, leer;
    Rechte rechte;
    public boolean darf(int k) { return erteilt.contains(k); }
    public void fragen(int k) {
      if (offen != 0) { leer++; rechte.ergebnis(k); return; }
      offen = k; dialoge.add(k);
    }
    void tippt(boolean ja) { int k = offen; offen = 0; if (ja) erteilt.add(k); rechte.ergebnis(k); }
  }

  static final StringBuilder log = new StringBuilder();
  static Rechte.Frage f(final String name) {
    return new Rechte.Frage() { public void antwort(boolean ja) { log.append(name).append(ja ? "+" : "-").append(' '); } };
  }
  static Android neu() { log.setLength(0); Android a = new Android(); a.rechte = new Rechte(a); return a; }
  static void p(String k, Android a) {
    System.out.println(k + "\t" + log.toString().trim() + " | dialoge=" + a.dialoge + " leer=" + a.leer);
  }

  public static void main(String[] x) {
    Android a = neu();
    a.rechte.stelle(KAMERA, "1", f("k1")); a.tippt(true);
    a.rechte.stelle(KAMERA, "2", f("k2"));
    p("Q:einzeln", a);

    a = neu();
    a.rechte.stelle(KAMERA, "1", f("k1")); a.rechte.stelle(KAMERA, "2", f("k2")); a.tippt(true);
    p("Q:doppelt_ja", a);

    a = neu();
    a.rechte.stelle(KAMERA, "1", f("k1")); a.rechte.stelle(KAMERA, "2", f("k2")); a.tippt(false);
    p("Q:doppelt_nein", a);

    // Kamera offen, der Standort kommt dazu: er wartet und wird danach gefragt.
    a = neu();
    a.rechte.stelle(KAMERA, "1", f("k1")); a.rechte.stelle(ORT, "2", f("o1")); a.tippt(true); a.tippt(true);
    p("Q:gemischt", a);

    // Inzwischen anderswo erteilt: kein zweiter Dialog.
    a = neu();
    a.rechte.stelle(KAMERA, "1", f("k1")); a.rechte.stelle(ORT, "2", f("o1")); a.erteilt.add(ORT); a.tippt(false);
    p("Q:inzwischen", a);

    // Die Seite zieht eine Frage zurueck: sie bekommt nichts, die andere schon.
    a = neu();
    a.rechte.stelle(KAMERA, "1", f("k1")); a.rechte.stelle(KAMERA, "2", f("k2")); a.rechte.zurueck("1"); a.tippt(true);
    p("Q:zurueck", a);

    // Eine Antwort, die wirft, nimmt den uebrigen ihre nicht weg.
    a = neu();
    a.rechte.stelle(KAMERA, "1", new Rechte.Frage() { public void antwort(boolean ja) { throw new IllegalStateException("schon beantwortet"); } });
    a.rechte.stelle(KAMERA, "2", f("k2")); a.rechte.stelle(ORT, "3", f("o1")); a.tippt(true); a.tippt(true);
    p("Q:wirft", a);

    // Die Activity geht zu Ende: alle bekommen ein Nein, das spaete Ergebnis tut nichts.
    a = neu();
    a.rechte.stelle(KAMERA, "1", f("k1")); a.rechte.stelle(ORT, "2", f("o1")); a.rechte.alleNein(); a.tippt(true);
    p("Q:ende", a);

    // Ein Ergebnis, auf das niemand wartet (eine fruehere Activity hat gefragt).
    a = neu();
    a.rechte.stelle(ORT, "1", f("o1")); a.rechte.ergebnis(KAMERA);
    p("Q:fremd", a);
  }
}
