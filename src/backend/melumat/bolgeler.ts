// Azərbaycan bölgələrinin sabit siyahısı.
// İstifadə yeri: AxtarisPaneli → BolgeSecici autocomplete.
// Sonradan admin paneldən idarə olunan dinamik mənbəyə keçirilə bilər.

export type Bolge = {
  ad: string;
  rayon: string;
  qrup: BolgeQrupu;
};

export type BolgeQrupu =
  | "Şimal"
  | "Qərb"
  | "Cənub"
  | "Mərkəz"
  | "Naxçıvan"
  | "Qarabağ";

// Rayonların hamısı (66 rayon və əsas şəhərlər) + turistik kəndlər. Hər qrupda əvvəlcə rayonlar, sonra kəndlər.
export const BOLGELER: Bolge[] = [
  // Şimal
  { ad: "Quba", rayon: "Quba", qrup: "Şimal" },
  { ad: "Qusar", rayon: "Qusar", qrup: "Şimal" },
  { ad: "Xaçmaz", rayon: "Xaçmaz", qrup: "Şimal" },
  { ad: "Şabran", rayon: "Şabran", qrup: "Şimal" },
  { ad: "Siyəzən", rayon: "Siyəzən", qrup: "Şimal" },
  { ad: "Xızı", rayon: "Xızı", qrup: "Şimal" },
  { ad: "Abşeron", rayon: "Abşeron", qrup: "Şimal" },
  { ad: "Xınalıq", rayon: "Quba", qrup: "Şimal" },
  { ad: "Laza", rayon: "Qusar", qrup: "Şimal" },

  // Qərb
  { ad: "Şəki", rayon: "Şəki", qrup: "Qərb" },
  { ad: "Qax", rayon: "Qax", qrup: "Qərb" },
  { ad: "Zaqatala", rayon: "Zaqatala", qrup: "Qərb" },
  { ad: "Balakən", rayon: "Balakən", qrup: "Qərb" },
  { ad: "Oğuz", rayon: "Oğuz", qrup: "Qərb" },
  { ad: "Qəbələ", rayon: "Qəbələ", qrup: "Qərb" },
  { ad: "Göygöl", rayon: "Göygöl", qrup: "Qərb" },
  { ad: "Daşkəsən", rayon: "Daşkəsən", qrup: "Qərb" },
  { ad: "Goranboy", rayon: "Goranboy", qrup: "Qərb" },
  { ad: "Samux", rayon: "Samux", qrup: "Qərb" },
  { ad: "Şəmkir", rayon: "Şəmkir", qrup: "Qərb" },
  { ad: "Gədəbəy", rayon: "Gədəbəy", qrup: "Qərb" },
  { ad: "Tovuz", rayon: "Tovuz", qrup: "Qərb" },
  { ad: "Qazax", rayon: "Qazax", qrup: "Qərb" },
  { ad: "Ağstafa", rayon: "Ağstafa", qrup: "Qərb" },
  { ad: "Gəncə", rayon: "Gəncə", qrup: "Qərb" },
  { ad: "Naftalan", rayon: "Naftalan", qrup: "Qərb" },
  { ad: "Kiş", rayon: "Şəki", qrup: "Qərb" },
  { ad: "İlisu", rayon: "Qax", qrup: "Qərb" },

  // Mərkəz
  { ad: "İsmayıllı", rayon: "İsmayıllı", qrup: "Mərkəz" },
  { ad: "Şamaxı", rayon: "Şamaxı", qrup: "Mərkəz" },
  { ad: "Ağsu", rayon: "Ağsu", qrup: "Mərkəz" },
  { ad: "Qobustan", rayon: "Qobustan", qrup: "Mərkəz" },
  { ad: "Ağdaş", rayon: "Ağdaş", qrup: "Mərkəz" },
  { ad: "Göyçay", rayon: "Göyçay", qrup: "Mərkəz" },
  { ad: "Ucar", rayon: "Ucar", qrup: "Mərkəz" },
  { ad: "Kürdəmir", rayon: "Kürdəmir", qrup: "Mərkəz" },
  { ad: "Zərdab", rayon: "Zərdab", qrup: "Mərkəz" },
  { ad: "Yevlax", rayon: "Yevlax", qrup: "Mərkəz" },
  { ad: "Mingəçevir", rayon: "Mingəçevir", qrup: "Mərkəz" },
  { ad: "Hacıqabul", rayon: "Hacıqabul", qrup: "Mərkəz" },
  { ad: "Şirvan", rayon: "Şirvan", qrup: "Mərkəz" },
  { ad: "Bakı", rayon: "Bakı", qrup: "Mərkəz" },
  { ad: "Sumqayıt", rayon: "Sumqayıt", qrup: "Mərkəz" },
  { ad: "Lahıc", rayon: "İsmayıllı", qrup: "Mərkəz" },

  // Cənub
  { ad: "Lənkəran", rayon: "Lənkəran", qrup: "Cənub" },
  { ad: "Astara", rayon: "Astara", qrup: "Cənub" },
  { ad: "Lerik", rayon: "Lerik", qrup: "Cənub" },
  { ad: "Masallı", rayon: "Masallı", qrup: "Cənub" },
  { ad: "Yardımlı", rayon: "Yardımlı", qrup: "Cənub" },
  { ad: "Cəlilabad", rayon: "Cəlilabad", qrup: "Cənub" },
  { ad: "Biləsuvar", rayon: "Biləsuvar", qrup: "Cənub" },
  { ad: "Neftçala", rayon: "Neftçala", qrup: "Cənub" },
  { ad: "Salyan", rayon: "Salyan", qrup: "Cənub" },
  { ad: "Sabirabad", rayon: "Sabirabad", qrup: "Cənub" },
  { ad: "Saatlı", rayon: "Saatlı", qrup: "Cənub" },
  { ad: "İmişli", rayon: "İmişli", qrup: "Cənub" },
  { ad: "Beyləqan", rayon: "Beyləqan", qrup: "Cənub" },

  // Naxçıvan
  { ad: "Naxçıvan", rayon: "Naxçıvan", qrup: "Naxçıvan" },
  { ad: "Babək", rayon: "Babək", qrup: "Naxçıvan" },
  { ad: "Culfa", rayon: "Culfa", qrup: "Naxçıvan" },
  { ad: "Ordubad", rayon: "Ordubad", qrup: "Naxçıvan" },
  { ad: "Şahbuz", rayon: "Şahbuz", qrup: "Naxçıvan" },
  { ad: "Şərur", rayon: "Şərur", qrup: "Naxçıvan" },
  { ad: "Sədərək", rayon: "Sədərək", qrup: "Naxçıvan" },
  { ad: "Kəngərli", rayon: "Kəngərli", qrup: "Naxçıvan" },

  // Qarabağ
  { ad: "Şuşa", rayon: "Şuşa", qrup: "Qarabağ" },
  { ad: "Xankəndi", rayon: "Xankəndi", qrup: "Qarabağ" },
  { ad: "Ağdam", rayon: "Ağdam", qrup: "Qarabağ" },
  { ad: "Füzuli", rayon: "Füzuli", qrup: "Qarabağ" },
  { ad: "Xocalı", rayon: "Xocalı", qrup: "Qarabağ" },
  { ad: "Xocavənd", rayon: "Xocavənd", qrup: "Qarabağ" },
  { ad: "Tərtər", rayon: "Tərtər", qrup: "Qarabağ" },
  { ad: "Bərdə", rayon: "Bərdə", qrup: "Qarabağ" },
  { ad: "Ağcabədi", rayon: "Ağcabədi", qrup: "Qarabağ" },
  { ad: "Laçın", rayon: "Laçın", qrup: "Qarabağ" },
  { ad: "Kəlbəcər", rayon: "Kəlbəcər", qrup: "Qarabağ" },
  { ad: "Qubadlı", rayon: "Qubadlı", qrup: "Qarabağ" },
  { ad: "Zəngilan", rayon: "Zəngilan", qrup: "Qarabağ" },
  { ad: "Cəbrayıl", rayon: "Cəbrayıl", qrup: "Qarabağ" },
];

// Yazılan mətnə görə bölgələri süzür (kiçik/böyük hərf, AZ hərfləri nəzərə alınır).
export function bolgeleriSuz(soz: string): Bolge[] {
  const t = soz.trim().toLocaleLowerCase("az-AZ");
  if (!t) return BOLGELER;
  return BOLGELER.filter(
    (b) =>
      b.ad.toLocaleLowerCase("az-AZ").includes(t) ||
      b.rayon.toLocaleLowerCase("az-AZ").includes(t),
  );
}

// Bölgələri qrupa görə qruplaşdırır (boş input zamanı kateqoriya görünüşü üçün).
export function bolgeleriQruplasdir(siyahi: Bolge[]): Record<BolgeQrupu, Bolge[]> {
  const netice = {
    "Şimal": [],
    "Qərb": [],
    "Cənub": [],
    "Mərkəz": [],
    "Naxçıvan": [],
    "Qarabağ": [],
  } as Record<BolgeQrupu, Bolge[]>;
  for (const b of siyahi) netice[b.qrup].push(b);
  return netice;
}
