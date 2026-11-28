import { RequestManager, SearchRequest } from '@paperback/types'
import { DOMAIN } from './Hentai2Read'
import entities = require('entities')

export const decodeHTMLEntity = (str: string): string => {
    return entities.decodeHTML(str)
}

export const buildSearchUrl = async (
    requestManager: RequestManager,
    query: SearchRequest,
    page: number
): Promise<string> => {
    const params: string[] = []
    const q = (query.title ?? '').trim()
    if (q) {
        params.push(`q=${encodeURIComponent(q)}`)
    }

    const withIds: string[] = (query.includedTags ?? []).map(t => t.id)
    const withoutIds: string[] = (query.excludedTags ?? []).map(t => t.id)

    const rawArtist = query.parameters?.['artist']
    const artistName = (Array.isArray(rawArtist) ? rawArtist[0] ?? '' : String(rawArtist ?? '')).trim()

    if (artistName) {
        try {
            const artistReq = App.createRequest({
                url: `${DOMAIN}/search/artists?q=${encodeURIComponent(artistName)}`,
                method: 'GET',
                headers: { 'Accept': 'application/json' }
            })
            const artistRes = await requestManager.schedule(artistReq, 1)
            const artists = JSON.parse(artistRes.data as string) as { id: number; name: string }[]
            if (Array.isArray(artists) && artists.length > 0) {
                const match =
                    artists.find(a => a.name.toLowerCase() === artistName.toLowerCase()) ??
                    artists[0]
                if (match?.id) {
                    withIds.push(match.id.toString())
                }
            }
        } catch {
            // Ignore errors if artist endpoint fails or returns HTML
        }
    }

    if (withIds.length > 0) {
        params.push(`with=${withIds.join(',')}`)
    }
    if (withoutIds.length > 0) {
        params.push(`without=${withoutIds.join(',')}`)
    }
    params.push(`page=${page}`)

    return `${DOMAIN}/search?${params.join('&')}`
}
