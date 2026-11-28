import { RequestManager, SearchRequest } from '@paperback/types'
import { DOMAIN } from './Hentai2Read'
import entities = require('entities')

export const decodeHTMLEntity = (str: string): string => {
    return entities.decodeHTML(str ?? '')
}

export const buildSearchUrl = async (
    requestManager: RequestManager,
    query: SearchRequest,
    page: number
): Promise<string> => {
    const params: string[] = []
    const q = typeof query?.title === 'string' ? query.title.trim() : ''
    if (q) {
        params.push(`q=${encodeURIComponent(q)}`)
    }

    const withIds: string[] = []
    if (Array.isArray(query?.includedTags)) {
        for (const t of query.includedTags) {
            if (t?.id) withIds.push(String(t.id))
        }
    }

    const withoutIds: string[] = []
    if (Array.isArray(query?.excludedTags)) {
        for (const t of query.excludedTags) {
            if (t?.id) withoutIds.push(String(t.id))
        }
    }

    let artistName = ''
    try {
        const rawArtist = query?.parameters ? query.parameters['artist'] : undefined
        if (Array.isArray(rawArtist)) {
            artistName = String(rawArtist[0] ?? '').trim()
        } else if (typeof rawArtist === 'string') {
            artistName = rawArtist.trim()
        }
    } catch {
        artistName = ''
    }

    if (artistName) {
        try {
            const artistReq = App.createRequest({
                url: `${DOMAIN}/search/artists?q=${encodeURIComponent(artistName)}`,
                method: 'GET',
                headers: { 'Accept': 'application/json' }
            })
            const artistRes = await requestManager.schedule(artistReq, 1)
            const artists = JSON.parse((artistRes.data as string) ?? '[]')
            if (Array.isArray(artists) && artists.length > 0) {
                const match =
                    artists.find((a: any) => String(a?.name ?? '').toLowerCase() === artistName.toLowerCase()) ??
                    artists[0]
                if (match?.id) {
                    withIds.push(String(match.id))
                }
            }
        } catch {
            // Ignore artist autocomplete failure
        }
    }

    if (withIds.length > 0) {
        params.push(`with=${withIds.join(',')}`)
    }
    if (withoutIds.length > 0) {
        params.push(`without=${withoutIds.join(',')}`)
    }

    // If no search query, tags, or artist filter is provided, browse newest instead of hitting /search with empty params
    if (params.length === 0) {
        return `${DOMAIN}/browse/newest/page-${page}`
    }

    params.push(`page=${page}`)
    return `${DOMAIN}/search?${params.join('&')}`
}
