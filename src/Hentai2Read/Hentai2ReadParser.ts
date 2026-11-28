import {
    Chapter,
    ChapterDetails,
    PagedResults,
    PartialSourceManga,
    SearchField,
    SearchFieldType,
    Tag,
    TagSection
} from '@paperback/types'
import {
    decodeHTMLEntity
} from './Hentai2ReadHelper'
import {
    getTagId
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

    const groups = Array.isArray(book.groups) ? book.groups : []
    for (const group of groups) {
        const groupName = String(group.label ?? group.kind ?? '').toLowerCase()
        const groupTags = Array.isArray(group.tags) ? group.tags : []

        if (groupName.includes('author') && groupTags.length > 0) {
            author = groupTags.map((t: any) => t.name).join(', ')
        }
        if (groupName.includes('artist') && groupTags.length > 0) {
            artist = groupTags.map((t: any) => t.name).join(', ')
        }
        if (groupName.includes('publisher') && groupTags.length > 0) {
            const pubName = groupTags.map((t: any) => t.name).join(', ')
            author = author ? `${author}, ${pubName}` : pubName
        }

        for (const tag of groupTags) {
            const id = tag.id?.toString() ?? (await getTagId(tag.name))
            if (!tag.name) continue
            arrayTags.push({ id: id ?? tag.name, label: decodeHTMLEntity(tag.name) })
        }
    }

    const bookTags = Array.isArray(book.tags) ? book.tags : []
    for (const tag of bookTags) {
        const id = tag.id?.toString() ?? (await getTagId(tag.name))
        if (!tag.name) continue
        if (!arrayTags.some(t => t.label === tag.name)) {
            arrayTags.push({ id: id ?? tag.name, label: decodeHTMLEntity(tag.name) })
        }
    }

    const description = book.description || book.facts || ''

    const tagSections: TagSection[] = []
    if (arrayTags.length > 0) {
        tagSections.push(
            App.createTagSection({
                id: '0',
                label: 'Tags',
                tags: arrayTags.map(x => App.createTag(x))
            })
        )
    }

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
    const rawChapters = Array.isArray(props?.chapters) ? props.chapters : []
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
    let imageUrls: string[] = Array.isArray(props?.images) ? props.images : []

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
    const data = Array.isArray(paginated.data) ? paginated.data : []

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
        App.createSearchField({
            id: 'artist',
            name: 'Artist',
            type: SearchFieldType.text,
            value: ''
        }),
        App.createSearchField({
            id: 'type',
            name: 'Types',
            type: SearchFieldType.dropdown,
            options: [
                App.createSourceOption({ id: '', value: 'All' }),
                App.createSourceOption({ id: 'doujinshi', value: 'Doujinshi' }),
                App.createSourceOption({ id: 'manga', value: 'Manga' }),
                App.createSourceOption({ id: 'imageset', value: 'Image Set' })
            ],
            value: ''
        }),
        App.createSearchField({
            id: 'status',
            name: 'Status',
            type: SearchFieldType.dropdown,
            options: [
                App.createSourceOption({ id: '', value: 'All' }),
                App.createSourceOption({ id: 'ongoing', value: 'Ongoing' }),
                App.createSourceOption({ id: 'completed', value: 'Completed' })
            ],
            value: ''
        }),
        App.createSearchField({
            id: 'sort',
            name: 'Sort',
            type: SearchFieldType.dropdown,
            options: [
                App.createSourceOption({ id: 'newest', value: 'Newest' }),
                App.createSourceOption({ id: 'most-viewed', value: 'Most Viewed' }),
                App.createSourceOption({ id: 'trending', value: 'Trending' }),
                App.createSourceOption({ id: 'top-rated', value: 'Top Rated' })
            ],
            value: 'newest'
        })
    ]
}

export const parseSearchResults = ($: CheerioStatic, metadata: any): PagedResults => {
    const page: number = metadata?.page ?? 1
    const props = parseInertiaProps<any>($)
    const paginated = props?.books ?? {}
    const data = Array.isArray(paginated.data) ? paginated.data : []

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

    const currentPage = Number(paginated.page ?? page) || page
    const lastPage = Number(paginated.last_page ?? paginated.lastPage ?? currentPage) || currentPage

    const hasNext = currentPage < lastPage
    const nextMetadata = hasNext ? { page: currentPage + 1 } : undefined

    return App.createPagedResults({
        results: mangas,
        metadata: nextMetadata
    })
}

export const parseSearchTags = async (): Promise<TagSection[]> => {
    return []
}

export const parseViewMoreItems = ($: CheerioStatic, metadata: any): PagedResults => {
    return parseSearchResults($, metadata)
}
