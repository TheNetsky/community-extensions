import { Tag } from '@paperback/types'
import { decodeHTMLEntity } from './Hentai2ReadHelper'

export let categories: Tag[] = []
export let tags: Tag[] = []

export const getTagId = async (label: string): Promise<string | null> => {
    const category = categories.find(tag => tag.label === label)
    if (category) return category.id

    const tag = tags.find(tagVar => tagVar.label === label)
    if (tag) return tag.id

    return null
}

export const populateTags = async (tagsJsonRaw: string, $categoryPage: CheerioStatic) => {
    if (categories.length !== 0 && tags.length !== 0) {
        return
    }

    try {
        const rawTags = JSON.parse(tagsJsonRaw) as { id: number; name: string }[]
        tags = rawTags.map(t =>
            App.createTag({
                id: t.id.toString(),
                label: decodeHTMLEntity(t.name)
            })
        )
    } catch {
        tags = []
    }

    try {
        const scriptContent = $categoryPage('script[data-page="app"]').html()
        if (scriptContent) {
            const parsed = JSON.parse(scriptContent)
            const catData = parsed?.props?.tags?.data ?? []
            categories = catData.map((c: { id: number; name: string }) =>
                App.createTag({
                    id: c.id.toString(),
                    label: decodeHTMLEntity(c.name)
                })
            )
        }
    } catch {
        categories = []
    }
}
