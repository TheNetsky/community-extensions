import { decodeHTMLEntity } from './Hentai2ReadHelper'

export interface RawTag {
    id: string
    label: string
}

export let categories: RawTag[] = []

export const getTagId = async (label: string): Promise<string | null> => {
    const category = categories.find(tag => tag.label === label)
    if (category) return category.id
    return null
}

export const populateTags = async ($categoryPage: CheerioStatic | null) => {
    if (categories.length !== 0) {
        return
    }

    if ($categoryPage) {
        try {
            const scriptContent = $categoryPage('script[data-page="app"]').html()
            if (scriptContent) {
                const parsed = JSON.parse(scriptContent)
                const catData = parsed?.props?.tags?.data ?? parsed?.props?.categories ?? []
                if (Array.isArray(catData)) {
                    categories = catData
                        .filter((c: any) => c?.id && c?.name)
                        .map((c: any) => ({
                            id: String(c.id),
                            label: decodeHTMLEntity(String(c.name))
                        }))
                }
            }
        } catch {
            categories = []
        }
    }
}
