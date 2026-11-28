import { Tag } from '@paperback/types'
import { decodeHTMLEntity } from './Hentai2ReadHelper'

export let categories: Tag[] = []

export const getTagId = async (label: string): Promise<string | null> => {
    const category = categories.find(tag => tag.label === label)
    if (category) return category.id
    return null
}

export const populateTags = async (_tagsJsonRaw: string, $categoryPage: CheerioStatic) => {
    if (categories.length !== 0) {
        return
    }

    try {
        const scriptContent = $categoryPage('script[data-page="app"]').html()
        if (scriptContent) {
            const parsed = JSON.parse(scriptContent)
            const catData = parsed?.props?.tags?.data ?? parsed?.props?.categories ?? []
            if (Array.isArray(catData)) {
                categories = catData.map((c: { id: number; name: string }) =>
                    App.createTag({
                        id: c.id.toString(),
                        label: decodeHTMLEntity(c.name)
                    })
                )
            }
        }
    } catch {
        categories = []
    }

    if (categories.length === 0) {
        categories = [
            App.createTag({ id: 'doujinshi', label: 'Doujinshi' }),
            App.createTag({ id: 'original', label: 'Original' }),
            App.createTag({ id: 'imageset', label: 'Image set' })
        ]
    }
}
