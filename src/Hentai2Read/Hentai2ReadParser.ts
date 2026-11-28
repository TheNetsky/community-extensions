import {
    Chapter,
    ChapterDetails,
    PagedResults,
    PartialSourceManga,
    SearchField,
    Tag,
    TagSection
} from '@paperback/types'
import {
    decodeHTMLEntity
} from './Hentai2ReadHelper'
import {
    categories,
    getTagId,
    tags
} from './Hentai2ReadTags'

const parseInertiaProps = <T>($: CheerioStatic): T | null => {
    try {
        const scriptContent = $('script[data-page="app"]').html()
        if (!scriptContent) return null
        const parsed = JSON.parse(scriptContent)
        return parsed.props as T
    } catch {
        return null
    }
}

export const parseMangaDetails = async ($: CheerioStatic, mangaId: string) => {
    const props = parseInertiaProps<any>($)
    const book = props?.book ?? {}

    const titles = [decodeHTMLEntity(book.title ?? '')]
    const image = book.cover ?? ''
    const status = book.status?.label ?? ''

    let author = ''
    let artist = ''
    const arrayTags: Tag[] = []

    const groups = book.groups ?? []
    for (const group of groups) {
        if (group.kind === 'author' && group.tags?.length > 0) {
            author = group.tags.map((t: any) => t.name).join(', ')
        }
        if (group.kind === 'artist' && group.tags?.length > 0) {
            artist = group.tags.map((t: any) => t.name).join(', ')
        }
        if (group.kind === 'content' || group.kind === 'tag' || group.kind === 'category') {
            for (const tag of group.tags ?? []) {
                const id = tag.id?.toString() ?? (await getTagId(tag.name))
                if (!id || !tag.name) continue
                arrayTags.push({ id: id, label: decodeHTMLEntity(tag.name) })
            }
        }
    }

    for (const tag of book.tags ?? []) {
        const id = tag.id?.toString() ?? (await getTagId(tag.name))
        if (!id || !tag.name) continue
        if (!arrayTags.some(t => t.id === id)) {
            arrayTags.push({ id: id, label: decodeHTMLEntity(tag.name) })
        }
    }

    const description = book.description || book.facts || ''

    const tagSections: TagSection[] = [
        App.createTagSection({
            id: '0',
            label: 'content',
            tags: arrayTags.map(x => App.createTag(x))
        })
    ]

    return App.createSourceManga({
        id: mangaId,
        mangaInfo: App.createMangaInfo({
            titles: titles,
            image: image,
            status: status,
            author: author,
            artist: artist,
            tags: tagSections,
            desc: description
        })
    })
}

export const parseChapters = ($: CheerioStatic, mangaId: string): Chapter[] => {
    const props = parseInertiaProps<any>($)
    const rawChapters = props?.chapters ?? []
    const bookTitle = props?.book?.title ?? ''

    const chapters: Chapter[] = []
    for (const ch of rawChapters) {
        const chapterId = ch.url?.replace(/^\//, '') ?? ''
        const title = ch.title && ch.title !== bookTitle ? ch.title : `Chapter ${ch.number}`
        const chapNum = parseFloat(ch.number) || 0
        const langCode = '🇬🇧'
        const date = ch.date ? new Date(ch.date) : new Date()

        chapters.push(
            App.createChapter({
                id: chapterId,
                chapNum: chapNum,
                name: decodeHTMLEntity(title),
                time: date,
                langCode: langCode,
                locked: ch.isMembers ?? false
            })
        )
    }
    return chapters
}

export const parseChapterDetails = ($: CheerioStatic, mangaId: string, chapterId: string): ChapterDetails => {
    const props = parseInertiaProps<any>($)
    let imageUrls: string[] = props?.images ?? []

    imageUrls = imageUrls.map((imageUrl: string) => {
        if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
            return imageUrl
        }
        return 'https://static.hentaicdn.com/hentai/' + imageUrl
    })

    return App.createChapterDetails({
        id: chapterId,
        mangaId: mangaId,
        pages: imageUrls
    })
}

export const parseHomePageSectionMangas = ($: CheerioStatic): PartialSourceManga[] => {
    const props = parseInertiaProps<any>($)
    const paginated = props?.books ?? props?.data ?? props ?? {}
    const data = paginated.data ?? []

    const section_Array: PartialSourceManga[] = []
    for (const manga of data) {
        if (manga.type === 'video' || manga.kind === 'video') continue
        const image = manga.cover ?? ''
        const title = manga.title ?? ''
        const id = manga.url?.replace(/^\//, '')?.replace(/\/$/, '') ?? ''

        if (!id || !title) continue
        section_Array.push(App.createPartialSourceManga({
            image: image,
            title: decodeHTMLEntity(title),
            mangaId: id
        }))
    }

    return section_Array
}

export const parseSearchFields = (): SearchField[] => {
    return [
        App.createSearchField({ id: 'artist', name: 'Artist', placeholder: 'Konomi' })
    ]
}

export const parseSearchResults = ($: CheerioStatic, metadata: any): PagedResults => {
    const page: number = metadata?.page ?? 1
    const props = parseInertiaProps<any>($)
    const paginated = props?.books ?? {}
    const data = paginated.data ?? []

    const mangas: PartialSourceManga[] = []
    for (const manga of data) {
        if (manga.type === 'video' || manga.kind === 'video') continue
        const image = manga.cover ?? ''
        const title = manga.title ?? ''
        const id = manga.url?.replace(/^\//, '')?.replace(/\/$/, '') ?? ''

        if (!id || !title) continue
        mangas.push(App.createPartialSourceManga({
            image: image,
            title: decodeHTMLEntity(title),
            mangaId: id
        }))
    }

    const currentPage = paginated.page ?? page
    const lastPage = paginated.last_page ?? paginated.lastPage ?? currentPage

    const hasNext = currentPage < lastPage
    metadata = hasNext ? { page: currentPage + 1 } : undefined

    return App.createPagedResults({
        results: mangas,
        metadata
    })
}

export const parseSearchTags = async (): Promise<TagSection[]> => {
    return [
        App.createTagSection({
            id: 'tab-category',
            label: 'CATEGORY',
            tags: categories
        }),
        App.createTagSection({
            id: 'tab-tag',
            label: 'TAGS',
            tags: tags
        })
    ]
}

export const parseViewMoreItems = ($: CheerioStatic, metadata: any): PagedResults => {
    return parseSearchResults($, metadata)
}
