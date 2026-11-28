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

export const parseChapterDetails = ($: Che
