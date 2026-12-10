// Privacy policy, terms and the health note – shown in the app (/legal/:doc). Written for how the app works today:
// everything on the phone, optional backup in the user's own GitHub. Update when the database comes.
export const LEGAL_DATE = '2026-12-10'
// who provides the app (Polish law on electronic services, App Store / Google Play contact, GDPR controller)
export const OWNER = 'Dawid Polczyk'
export const EMAIL = 'sorrger@gmail.com'
export const CONTACT = EMAIL
export const SITE = 'https://sorrger.github.io/gym/'

const pl = {
  privacy: {
    title: 'Polityka prywatności',
    parts: [
      ['Kto odpowiada za apkę', 'Inch Up udostępnia ' + OWNER + ' (osoba prywatna, Polska). Kontakt we wszystkich sprawach, także prywatności: ' + EMAIL + '. Odpowiadamy w ciągu 30 dni.'],
      ['Najważniejsze', 'Inch Up nie ma własnego serwera. Twoje dane są zapisane tylko w pamięci Twojego telefonu. Nie dostajemy ich, nie sprzedajemy, nie udostępniamy nikomu, nie mamy reklam, analityki ani ciasteczek śledzących.'],
      ['Jakie dane zapisuje apka', 'Treningi (ćwiczenia, serie, ciężary, powtórzenia, notatki), plan treningowy, nick, dane z profilu (np. płeć, wzrost, poziom, cel), ustawienia i zdobyte odznaki, a jeśli z nich korzystasz: waga ciała, obwody, przerwy z powodu kontuzji lub choroby, zaznaczony ból przy ćwiczeniu oraz zdjęcia sylwetki. Waga, obwody, kontuzje, choroby, ból i zdjęcia to dane o zdrowiu – zapisują się tylko wtedy, gdy sam je wpiszesz. Szczegóły: „Dane o zdrowiu”.'],
      ['Po co i na jakiej podstawie', 'Wyłącznie po to, żeby apka działała dla Ciebie: zapisywała treningi, podpowiadała ciężary i pokazywała postępy. Wszystko liczy się w telefonie, więc dziś to Ty decydujesz o swoich danych – my ich nie dostajemy. Gdy założysz konto w chmurze, podstawą będzie świadczenie usługi, o którą prosisz (art. 6 ust. 1 lit. b RODO), i dotyczy to tylko treningów, planu i ustawień – dane o zdrowiu zostaną w telefonie.'],
      ['Zdjęcia sylwetki', 'Zdjęcia zostają w telefonie: nie trafiają do kopii na GitHubie ani do zwykłego pliku kopii. Jedyny wyjątek to „Kopia z hasłem”, którą sam zapisujesz – jest zaszyfrowana Twoim hasłem. Zdjęcia możesz też zablokować kodem.'],
      ['Kopia na GitHubie (opcjonalnie)', 'Jeśli wkleisz swój token GitHuba, apka zapisuje kopię w ukrytym (secret) Giście na Twoim własnym koncie GitHub (GitHub, Inc., USA) na zasadach jego polityki prywatności. Robisz to Ty, na swoim koncie – my tych danych nie widzimy. Token zostaje tylko w telefonie. Wyłączysz to w Ustawienia → Kopia zapasowa.'],
      ['Strona apki', 'Wersję w przeglądarce pobierasz ze strony ' + SITE + ' udostępnianej przez GitHub Pages (GitHub, Inc.). Jak każdy serwer, GitHub zapisuje techniczne dane połączenia (np. adres IP) na zasadach swojej polityki prywatności. Apka ze sklepu (App Store / Google Play) jest pobierana ze sklepu na jego zasadach.'],
      ['Pliki, które sam eksportujesz', 'Plik kopii (JSON), arkusz (CSV) i „Kopia z hasłem” zapisują się tam, gdzie wskażesz. Kopia z hasłem zawiera wszystko, także dane o zdrowiu i zdjęcia, i jest zaszyfrowana (AES-256) hasłem, które znasz tylko Ty – bez niego nikt jej nie otworzy, także my, a zapomnianego hasła nie da się odzyskać. Od chwili zapisania to Ty decydujesz, gdzie te pliki trzymasz i komu je dajesz.'],
      ['Jak długo', 'Dane są w telefonie, dopóki ich nie usuniesz: Ustawienia → Kopia zapasowa → „Usuń wszystkie moje dane”, albo usuwając apkę. Gist na GitHubie usuwasz sam na swoim koncie.'],
      ['Twoje prawa', 'Masz prawo do wglądu w dane i ich kopii (eksport do pliku), poprawienia, usunięcia, przeniesienia i sprzeciwu – większość zrobisz sam w apce, w resztę pomożemy pod ' + EMAIL + '. Masz też prawo do skargi do organu ochrony danych (w Polsce: Prezes UODO, uodo.gov.pl; w innym kraju UE – do Twojego krajowego organu).'],
      ['Osoby spoza Polski', 'Te same zasady obowiązują wszędzie. Mieszkańcy UE, EOG, Wielkiej Brytanii i Szwajcarii mają prawa z RODO; mieszkańcy stanów USA z przepisami o prywatności (np. Kalifornia, Waszyngton, Kolorado, Wirginia) – prawa z tych przepisów, w tym do wglądu i usunięcia. Nie sprzedajemy danych ani nie używamy ich do reklam, nikomu ich nie przekazujemy.'],
      ['Dzieci', 'Apka jest dla osób od 16 lat. Nie zbieramy świadomie danych dzieci.'],
      ['Bezpieczeństwo', 'Apka działa tylko przez szyfrowane połączenia, nie wczytuje cudzych skryptów, a dane z plików sprawdza przed wczytaniem. Zdjęcia można zablokować kodem. Gdyby doszło do wycieku danych, które trafiłyby do nas, powiadomimy Cię i właściwe organy zgodnie z prawem.'],
      ['Zmiany', 'Gdy pojawi się konto w chmurze (logowanie Google/Apple), do chmury trafią tylko treningi, plan i zwykłe ustawienia. Dane o zdrowiu i zdjęcia zawsze zostaną wyłącznie w Twoim telefonie (dlatego nie wpisuj spraw zdrowotnych w notatkach do treningu – notatki są częścią treningu). Przed uruchomieniem kont ta polityka zostanie uzupełniona; o zmianach informujemy w apce, data wersji jest u góry.']
    ]
  },
  healthdata: {
    title: 'Dane o zdrowiu',
    parts: [
      ['Czym jest ten dokument', 'Osobna polityka dotycząca danych o zdrowiu (także „consumer health data” w rozumieniu przepisów stanu Waszyngton, USA). Udostępnia: ' + OWNER + ', ' + EMAIL + '.'],
      ['Jakie dane o zdrowiu', 'Waga ciała, obwody ciała, przerwy z powodu kontuzji (miejsce i stopień) lub choroby, zaznaczony ból przy ćwiczeniu, zdjęcia sylwetki oraz dane z profilu, z których można coś wywnioskować o zdrowiu (wzrost, płeć, cel np. redukcja). Wpisujesz je sam; żadne nie jest obowiązkowe.'],
      ['Po co', 'Tylko do działania apki dla Ciebie: tempo zmiany wagi, wykresy, lżejsze treningi po kontuzji lub chorobie, porównanie zdjęć.'],
      ['Skąd', 'Wyłącznie od Ciebie (to, co wpiszesz w apce).'],
      ['Komu udostępniamy', 'Nikomu. Nie sprzedajemy danych o zdrowiu i nie używamy ich do reklam. Dane zostają w Twoim telefonie; wyjątki to kopia, którą sam włączysz na swoim koncie GitHub (bez zdjęć), i „Kopia z hasłem”, którą sam zapisujesz jako zaszyfrowany plik.'],
      ['Twoje prawa i jak z nich skorzystać', 'Wgląd i kopia: eksport do pliku w Ustawienia → Kopia zapasowa. Usunięcie: „Usuń wszystkie moje dane” albo usunięcie pojedynczego wpisu. Cofnięcie zgody: przestań wpisywać lub usuń wpisy – apka działa dalej. Inne sprawy: ' + EMAIL + ', odpowiedź w ciągu 30 dni; jeśli odmówimy, możesz się odwołać tym samym mailem.']
    ]
  },
  terms: {
    title: 'Regulamin',
    parts: [
      ['Kto udostępnia apkę', OWNER + ', osoba prywatna, Polska. Kontakt: ' + EMAIL + '.'],
      ['Czym jest apka', 'Inch Up to darmowy dziennik treningowy z podpowiedziami ciężarów. Nie ma płatności, reklam ani subskrypcji.'],
      ['Wymagania', 'Telefon lub komputer z aktualną przeglądarką (Safari, Chrome) albo apka ze sklepu. Dla osób od 16 lat.'],
      ['Twoje dane', 'Dane należą do Ciebie i są w Twoim telefonie. Rób kopie (plik lub GitHub) – bez kopii utrata telefonu lub usunięcie apki oznacza utratę danych.'],
      ['Zasady korzystania', 'Nie próbuj psuć apki ani używać jej niezgodnie z prawem. Treści, które wpisujesz (notatki, nazwy), są Twoje i zostają u Ciebie.'],
      ['Bez gwarancji', 'Apka jest darmowa i dostarczana „tak jak jest”. Staramy się, żeby działała poprawnie, ale nie gwarantujemy braku błędów ani ciągłej dostępności – w zakresie, w jakim pozwala na to prawo. Nie ogranicza to praw, które masz jako konsument.'],
      ['Akceptacja', 'Korzystając z apki, potwierdzasz, że przeczytałeś(-aś) ten Regulamin i „Zdrowie i bezpieczeństwo” i je akceptujesz. Apka zapisuje na telefonie, którą wersję zaakceptowałeś(-aś); po ważnej zmianie poprosi o ponowną akceptację.'],
      ['Ryzyko treningu', 'Trening siłowy, test maksów i zmiany diety niosą ryzyko, którego nie da się wyeliminować: naciągnięcia i urazy mięśni, ścięgien i stawów, przeciążenia, upadek ciężaru, zasłabnięcie, a rzadko poważne problemy zdrowotne (np. sercowo-naczyniowe). Świadomie przyjmujesz to ryzyko.'],
      ['Na własne ryzyko', 'Trenujesz na własne ryzyko i sam(a) decydujesz, jaki ciężar podnosisz i czy ćwiczenie jest dla Ciebie bezpieczne. Podpowiedzi apki (ciężary, plan, test maksów, kalorie) to ogólne wskazówki – nie polecenie, żeby je wykonać. W najszerszym zakresie, na jaki pozwala prawo, udostępniający apkę nie odpowiada za kontuzje, urazy ani inne szkody wynikłe z treningu lub z korzystania z podpowiedzi. Nie wyłącza to odpowiedzialności, której prawo nie pozwala wyłączyć (np. za szkodę wyrządzoną umyślnie), ani Twoich praw jako konsumenta.'],
      ['Zdrowie', 'Apka nie jest wyrobem medycznym i nie zastępuje lekarza, fizjoterapeuty ani trenera. Zobacz „Zdrowie i bezpieczeństwo”.'],
      ['Twoje obowiązki', 'Przed rozpoczęciem treningu, a zwłaszcza przy chorobach, urazach, ciąży, lekach lub po dłuższej przerwie, skonsultuj się z lekarzem. Używaj sprawnego sprzętu, asekuracji i zabezpieczeń, a ciężar dobieraj do swoich możliwości – nawet jeśli apka podpowiada inaczej.'],
      ['Rozdzielność postanowień', 'Jeśli któreś postanowienie Regulaminu okaże się nieważne lub nie może być stosowane wobec Ciebie, pozostałe nadal obowiązują, a w miejsce nieważnego stosuje się przepisy prawa.'],
      ['Reklamacje', 'Problemy zgłaszaj na ' + EMAIL + ' – odpowiemy w ciągu 14 dni. Możesz też skorzystać z pozasądowych sposobów rozwiązywania sporów (np. rzecznik konsumentów).'],
      ['Sklepy z aplikacjami', 'Jeśli masz apkę z App Store lub Google Play, obowiązują też zasady tych sklepów. Apple i Google nie odpowiadają za apkę ani jej wsparcie.'],
      ['Prawo', 'Obowiązuje prawo polskie, ale nie odbiera Ci to ochrony, którą daje prawo kraju, w którym mieszkasz jako konsument.'],
      ['Zmiany', 'Regulamin może się zmienić razem z apką; aktualna wersja jest zawsze tutaj, a data wersji u góry.']
    ]
  },
  health: {
    title: 'Zdrowie i bezpieczeństwo',
    parts: [
      ['To nie jest porada medyczna', 'Podpowiedzi ciężarów, plan, lżejszy tydzień, powrót po przerwie lub kontuzji i ocena tempa zmiany wagi to ogólne zasady treningowe, a nie zalecenia medyczne ani rehabilitacja.'],
      ['Słuchaj ciała', 'Przerwij ćwiczenie, jeśli czujesz ból, zawroty głowy, duszność albo ucisk w klatce. Przy chorobach, urazach, ciąży lub lekach skonsultuj trening z lekarzem.'],
      ['Technika przed ciężarem', 'Animacje i opisy pokazują ruch w uproszczeniu. Jeśli nie jesteś pewien techniki, poproś trenera. Przy ciężkich ćwiczeniach używaj asekuracji i zabezpieczeń.'],
      ['Test maksów', 'Próba na 1 powtórzenie to najcięższy ciężar w treningu. Tylko dla osób od 18 lat. Rób ją tylko zdrowy(-a), wypoczęty(-a), z opanowaną techniką, z asekurantem albo na zabezpieczeniach (stojak, ograniczniki), nigdy przy bólu, kontuzji ani chorobie. Ciężary w teście to szacunki – możesz w każdej chwili przerwać lub wziąć mniej. Test robisz na własne ryzyko.']
    ]
  }
}

const en = {
  privacy: {
    title: 'Privacy policy',
    parts: [
      ['Who is responsible', 'Inch Up is provided by ' + OWNER + ' (private individual, Poland). Contact for everything, including privacy: ' + EMAIL + '. We reply within 30 days.'],
      ['In short', 'Inch Up has no server of its own. Your data is stored only on your phone. We don’t receive it, sell it or share it with anyone, and there are no ads, analytics or tracking cookies.'],
      ['What the app stores', 'Workouts (exercises, sets, weights, reps, notes), your training plan, nickname, profile details (e.g. sex, height, level, goal), settings and earned badges, and if you use them: body weight, measurements, breaks for injury or illness, pain marked on an exercise and body photos. Weight, measurements, injuries, illness, pain and photos are health data – they are stored only when you enter them yourself. Details: “Health data”.'],
      ['Why and on what basis', 'Only to make the app work for you: save workouts, suggest weights and show progress. Everything is calculated on the phone, so today you are in control of your data – we don’t receive it. When you create a cloud account, the basis will be providing the service you ask for (GDPR art. 6(1)(b)), and only for workouts, the plan and settings – health data stays on the phone.'],
      ['Body photos', 'Photos stay on your phone: they are not in the GitHub backup or the plain backup file. The only exception is the “Backup with a password” you save yourself – it is encrypted with your password. You can also lock the photos with a code.'],
      ['GitHub backup (optional)', 'If you paste your GitHub token, the app saves a backup in a secret Gist on your own GitHub account (GitHub, Inc., USA) under its privacy policy. You do this on your own account – we can’t see that data. The token stays on your phone. Turn it off in Settings → Backup.'],
      ['The app’s website', 'You load the browser version from ' + SITE + ', served by GitHub Pages (GitHub, Inc.). Like any server, GitHub logs technical connection data (e.g. your IP address) under its own privacy policy. The store app (App Store / Google Play) is downloaded from the store under its terms.'],
      ['Files you export', 'The backup file (JSON), the sheet (CSV) and the “Backup with a password” are saved wherever you choose. The password backup holds everything, including health data and photos, and is encrypted (AES-256) with a password only you know – without it nobody can open it, not even us, and a forgotten password can’t be recovered. From then on you decide where you keep these files and who gets them.'],
      ['How long', 'Data stays on your phone until you delete it: Settings → Backup → “Delete all my data”, or by removing the app. You delete the Gist yourself on your GitHub account.'],
      ['Your rights', 'You have the right to access and get a copy of your data (export to a file), to correct, delete and move it, and to object – most of it you can do yourself in the app; for the rest write to ' + EMAIL + '. You can also complain to a data protection authority (in Poland the President of UODO, uodo.gov.pl; elsewhere in the EU your national authority).'],
      ['Outside Poland', 'The same rules apply everywhere. Residents of the EU, EEA, UK and Switzerland have their GDPR rights; residents of US states with privacy laws (e.g. California, Washington, Colorado, Virginia) have the rights under those laws, including access and deletion. We don’t sell data, don’t use it for ads and don’t pass it on to anyone.'],
      ['Children', 'The app is for people aged 16 and over. We don’t knowingly collect children’s data.'],
      ['Security', 'The app uses encrypted connections only, loads no third-party scripts and checks data from files before loading it. Photos can be locked with a code. If data that reached us were ever breached, we would notify you and the authorities as the law requires.'],
      ['Changes', 'When cloud accounts arrive (Google/Apple sign-in), only workouts, the plan and ordinary settings will go to the cloud. Health data and photos will always stay on your phone only (so don’t write health matters in workout notes – notes are part of the workout). This policy will be updated before accounts start; we announce changes in the app, the version date is at the top.']
    ]
  },
  healthdata: {
    title: 'Health data',
    parts: [
      ['What this is', 'A separate policy for health data (also “consumer health data” under Washington State law, USA). Provided by: ' + OWNER + ', ' + EMAIL + '.'],
      ['Which health data', 'Body weight, body measurements, breaks for injury (where and how bad) or illness, pain marked on an exercise, body photos, and profile details that can say something about health (height, sex, a goal such as losing fat). You enter them yourself; none is required.'],
      ['Why', 'Only to make the app work for you: weight trend, charts, lighter workouts after an injury or illness, comparing photos.'],
      ['Where from', 'Only from you (what you enter in the app).'],
      ['Who we share it with', 'No one. We don’t sell health data and don’t use it for ads. It stays on your phone; the exceptions are a backup you turn on yourself on your own GitHub account (no photos) and the “Backup with a password” you save yourself as an encrypted file.'],
      ['Your rights and how to use them', 'Access and copy: export to a file in Settings → Backup. Deletion: “Delete all my data” or delete a single entry. Withdrawing consent: stop entering it or delete the entries – the app keeps working. Anything else: ' + EMAIL + ', reply within 30 days; if we refuse, you can appeal by replying to the same e-mail.']
    ]
  },
  terms: {
    title: 'Terms of use',
    parts: [
      ['Who provides the app', OWNER + ', private individual, Poland. Contact: ' + EMAIL + '.'],
      ['What the app is', 'Inch Up is a free training log with weight suggestions. No payments, ads or subscriptions.'],
      ['Requirements', 'A phone or computer with an up-to-date browser (Safari, Chrome) or the store app. For people aged 16 and over.'],
      ['Your data', 'Your data belongs to you and lives on your phone. Make backups (file or GitHub) – without one, losing the phone or removing the app means losing the data.'],
      ['Using the app', 'Don’t try to break the app or use it unlawfully. What you type (notes, names) is yours and stays with you.'],
      ['No warranty', 'The app is free and provided “as is”. We try to keep it working, but we don’t guarantee it is free of errors or always available – as far as the law allows. This does not limit your rights as a consumer.'],
      ['Acceptance', 'By using the app you confirm that you have read and accept these Terms and “Health and safety”. The app stores on the phone which version you accepted; after an important change it asks you to accept again.'],
      ['Training risk', 'Strength training, the max test and diet changes carry risks that cannot be removed: strains and injuries of muscles, tendons and joints, overuse, a dropped weight, fainting and, rarely, serious health problems (e.g. cardiovascular). You knowingly accept these risks.'],
      ['At your own risk', 'You train at your own risk and you decide what weight you lift and whether an exercise is safe for you. The app’s suggestions (weights, plan, max test, calories) are general guidance – not an instruction to do them. To the fullest extent the law allows, the person providing the app is not liable for injuries or other harm resulting from training or from using the suggestions. This does not exclude liability that the law does not allow to be excluded (e.g. for harm caused intentionally), nor your rights as a consumer.'],
      ['Health', 'The app is not a medical device and does not replace a doctor, physiotherapist or coach. See “Health and safety”.'],
      ['Your responsibilities', 'Before you start training – especially with illness, injury, pregnancy, medication or after a long break – check with a doctor. Use equipment in good condition, spotters and safety pins, and choose weights within your ability – even if the app suggests otherwise.'],
      ['Severability', 'If any part of these Terms turns out to be invalid or cannot be applied to you, the rest still applies, and the law applies in place of the invalid part.'],
      ['Complaints', 'Report problems to ' + EMAIL + ' – we reply within 14 days. You can also use out-of-court dispute resolution (e.g. a consumer ombudsman).'],
      ['App stores', 'If you got the app from the App Store or Google Play, their terms apply too. Apple and Google are not responsible for the app or its support.'],
      ['Law', 'Polish law applies, but this doesn’t take away the protection the law of the country you live in gives you as a consumer.'],
      ['Changes', 'These terms may change with the app; the current version is always here, with the version date at the top.']
    ]
  },
  health: {
    title: 'Health and safety',
    parts: [
      ['Not medical advice', 'Weight suggestions, the plan, the light week, coming back after a break or injury and the weight-trend verdicts are general training rules, not medical advice or rehabilitation.'],
      ['Listen to your body', 'Stop the exercise if you feel pain, dizziness, shortness of breath or chest pressure. With illness, injury, pregnancy or medication, check your training with a doctor.'],
      ['Technique before weight', 'Animations and descriptions show the movement simplified. If you are unsure about technique, ask a coach. Use spotters and safety pins for heavy lifts.'],
      ['Max test', 'A 1-rep attempt is the heaviest weight in training. Adults (18+) only. Do it only when healthy, rested and with solid technique, with a spotter or safety pins (rack, safety arms), never with pain, injury or illness. Weights in the test are estimates – you can stop or go lighter at any moment. You do the test at your own risk.']
    ]
  }
}

export const LEGAL = { pl, en }
export const DOCS = ['privacy', 'healthdata', 'terms', 'health']
