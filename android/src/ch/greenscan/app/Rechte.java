package ch.greenscan.app;

import java.util.ArrayList;

/**
 * Die Reihe der Berechtigungsfragen (Brett e919) — ohne Android, damit
 * `apk_check` sie ausfuehren kann (scripts/apk/RechteFahrer.java).
 *
 * <p>{@code requestPermissions} nimmt EINE Anfrage zur Zeit: eine zweite
 * bekommt sofort ein leeres Ergebnis, das wie „Nein" aussieht, obwohl niemand
 * gefragt wurde. Darum steht hier jede Frage der Seite in einer Reihe. Es ist
 * hoechstens ein Dialog offen; sein Ergebnis beantwortet alle Fragen nach
 * demselben Recht, dann kommt das naechste dran.
 *
 * <p>Nur auf dem UI-Faden benutzen (alle Rueckrufe kommen dort an).
 */
public final class Rechte {

  /** Was nur Android weiss bzw. tut. */
  public interface Rand {
    /** Ist das Recht zu dieser Kennung erteilt? Die Antwort gilt, nicht das Feld aus dem Ergebnis. */
    boolean darf(int kennung);
    /** Den Dialog oeffnen; das Ergebnis kommt ueber {@link Rechte#ergebnis}. */
    void fragen(int kennung);
  }

  /** Eine wartende Frage der Seite. */
  public interface Frage { void antwort(boolean ja); }

  private static final class Eintrag {
    final int kennung; final Object marke; final Frage frage;
    Eintrag(int kennung, Object marke, Frage frage) { this.kennung = kennung; this.marke = marke; this.frage = frage; }
  }

  private final Rand rand;
  private final ArrayList<Eintrag> reihe = new ArrayList<Eintrag>();
  /** Die Kennung, deren Dialog gerade offen ist — 0: keiner. */
  private int laeuft;

  public Rechte(Rand rand) { this.rand = rand; }

  /** Eine Frage der Seite. Ist das Recht schon da, kommt die Antwort sofort. */
  public void stelle(int kennung, Object marke, Frage frage) {
    reihe.add(new Eintrag(kennung, marke, frage));
    weiter();
  }

  /** Die Seite wartet nicht mehr auf diese Frage. */
  public void zurueck(Object marke) {
    for (int i = reihe.size() - 1; i >= 0; i--) if (reihe.get(i).marke == marke) reihe.remove(i);
  }

  /** Der Dialog zu {@code kennung} ist zu. Ein Ergebnis, auf das niemand wartet, tut nichts. */
  public void ergebnis(int kennung) {
    if (kennung != laeuft) return;
    laeuft = 0;
    beantworte(kennung, rand.darf(kennung));
    weiter();
  }

  /** Die Activity geht zu Ende: niemand antwortet mehr, also ist jede offene Frage ein Nein. */
  public void alleNein() {
    laeuft = 0;
    while (!reihe.isEmpty()) beantworte(reihe.get(0).kennung, false);
  }

  private void weiter() {
    while (laeuft == 0 && !reihe.isEmpty()) {
      int kennung = reihe.get(0).kennung;
      if (rand.darf(kennung)) { beantworte(kennung, true); continue; }
      laeuft = kennung;
      rand.fragen(kennung);
    }
  }

  private void beantworte(int kennung, boolean ja) {
    ArrayList<Eintrag> dran = new ArrayList<Eintrag>();
    for (int i = 0; i < reihe.size(); i++) if (reihe.get(i).kennung == kennung) dran.add(reihe.get(i));
    reihe.removeAll(dran);
    for (Eintrag e : dran) {
      // PermissionRequest wirft, wenn die Frage schon beantwortet ist — die uebrigen
      // bekommen ihre Antwort trotzdem.
      try { e.frage.antwort(ja); } catch (RuntimeException ignored) {}
    }
  }
}
