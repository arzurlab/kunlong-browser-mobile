export const LANGUAGES = [
  { id: 'system', name: 'Same as system' },
  { id: 'en', name: 'English' },
  { id: 'km', name: 'ខ្មែរ' },
  { id: 'es', name: 'Español' },
  { id: 'fr', name: 'Français' },
  { id: 'de', name: 'Deutsch' },
  { id: 'zh', name: '中文 (简体)' },
  { id: 'ja', name: '日本語' },
  { id: 'ko', name: '한국어' },
  { id: 'vi', name: 'Tiếng Việt' },
  { id: 'pt', name: 'Português' },
  { id: 'ru', name: 'Русский' },
  { id: 'id', name: 'Bahasa Indonesia' }
] as const

export type LanguageId = (typeof LANGUAGES)[number]['id']

const TRANSLATIONS: Record<string, Partial<Record<Exclude<LanguageId, 'system' | 'en'>, string>>> = {
  Bookmarks: {
    km: 'ចំណាំ',
    es: 'Marcadores',
    fr: 'Marque-pages',
    de: 'Lesezeichen',
    zh: '书签',
    ja: 'ブックマーク',
    ko: '북마크',
    vi: 'Dấu trang',
    pt: 'Favoritos',
    ru: 'Закладки',
    id: 'Bookmark'
  },
  History: {
    km: 'ប្រវត្តិ',
    es: 'Historial',
    fr: 'Historique',
    de: 'Verlauf',
    zh: '历史记录',
    ja: '履歴',
    ko: '방문 기록',
    vi: 'Lịch sử',
    pt: 'Histórico',
    ru: 'История',
    id: 'Riwayat'
  },
  Settings: {
    km: 'ការកំណត់',
    es: 'Configuración',
    fr: 'Paramètres',
    de: 'Einstellungen',
    zh: '设置',
    ja: '設定',
    ko: '설정',
    vi: 'Cài đặt',
    pt: 'Configurações',
    ru: 'Настройки',
    id: 'Pengaturan'
  },
  'Space Notes': {
    km: 'កំណត់ចំណាំ',
    es: 'Notas del espacio',
    fr: "Notes de l'espace",
    de: 'Bereichsnotizen',
    zh: '空间笔记',
    ja: 'スペースメモ',
    ko: '스페이스 메모',
    vi: 'Ghi chú',
    pt: 'Notas do espaço',
    ru: 'Заметки',
    id: 'Catatan Ruang'
  },
  'Privacy Shield': {
    km: 'ខែលឯកជនភាព',
    es: 'Escudo de privacidad',
    fr: 'Protection vie privée',
    de: 'Datenschutzschild',
    zh: '隐私盾',
    ja: 'プライバシーシールド',
    ko: '개인정보 보호',
    vi: 'Khiên bảo mật',
    pt: 'Escudo de privacidade',
    ru: 'Защита приватности',
    id: 'Perisai Privasi'
  },
  'New Private Tab': {
    km: 'ផ្ទាំងឯកជនថ្មី',
    es: 'Nueva pestaña privada',
    fr: 'Nouvel onglet privé',
    de: 'Neuer privater Tab',
    zh: '新建隐私标签页',
    ja: '新しいプライベートタブ',
    ko: '새 시크릿 탭',
    vi: 'Thẻ riêng tư mới',
    pt: 'Nova aba privada',
    ru: 'Новая приватная вкладка',
    id: 'Tab Pribadi Baru'
  },
  'Copy Clean Link': {
    km: 'ចម្លងតំណស្អាត',
    es: 'Copiar enlace limpio',
    fr: 'Copier le lien propre',
    de: 'Bereinigten Link kopieren',
    zh: '复制纯净链接',
    ja: 'クリーンリンクをコピー',
    ko: '깨끗한 링크 복사',
    vi: 'Sao chép liên kết sạch',
    pt: 'Copiar link limpo',
    ru: 'Копировать чистую ссылку',
    id: 'Salin Tautan Bersih'
  },
  'Open in System Browser': {
    km: 'បើកក្នុងកម្មវិធីរុករកប្រព័ន្ធ',
    es: 'Abrir en el navegador del sistema',
    fr: 'Ouvrir dans le navigateur système',
    de: 'Im Systembrowser öffnen',
    zh: '在系统浏览器中打开',
    ja: 'システムブラウザで開く',
    ko: '시스템 브라우저에서 열기',
    vi: 'Mở bằng trình duyệt hệ thống',
    pt: 'Abrir no navegador do sistema',
    ru: 'Открыть в системном браузере',
    id: 'Buka di Browser Sistem'
  },
  'Search or enter URL': {
    km: 'ស្វែងរក ឬបញ្ចូល URL',
    es: 'Buscar o introducir URL',
    fr: 'Rechercher ou saisir une URL',
    de: 'Suchen oder URL eingeben',
    zh: '搜索或输入网址',
    ja: '検索またはURLを入力',
    ko: '검색 또는 URL 입력',
    vi: 'Tìm kiếm hoặc nhập URL',
    pt: 'Pesquisar ou inserir URL',
    ru: 'Поиск или введите URL',
    id: 'Cari atau masukkan URL'
  }
}

export function resolveActiveLanguage(settingLang?: string): Exclude<LanguageId, 'system'> {
  if (settingLang && settingLang !== 'system' && LANGUAGES.some((l) => l.id === settingLang)) {
    return settingLang as Exclude<LanguageId, 'system'>
  }
  if (typeof navigator !== 'undefined' && navigator.language) {
    const code = navigator.language.slice(0, 2).toLowerCase()
    if (LANGUAGES.some((l) => l.id === code)) {
      return code as Exclude<LanguageId, 'system'>
    }
  }
  return 'en'
}

export function translate(key: string, settingLang?: string): string {
  const lang = resolveActiveLanguage(settingLang)
  if (lang === 'en') return key
  return TRANSLATIONS[key]?.[lang] ?? key
}
