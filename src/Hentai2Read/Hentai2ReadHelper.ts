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

    const artistName = (query.parameters?.['artist'] ?? '').trim()
    if (artistName) {
        const artistReq = App.createRequest({
            url: `${DOMAIN}/search/artists?q=${encodeURIComponent(artistName)}`,
            method: 'GET',
            headers: { 'Accept': 'application/json' }
        })
        const artistRes = await requestManager.schedule(artistReq, 1)
        try {
            const artists = JSON.parse(artistRes.data as string) as { id: number; name: string }[]
            const match =
                artists.find(a => a.name.toLowerCase() === artistName.toLowerCase()) ??
                artists[0]
            if (match) {
                withIds.push(match.id.toString())
            }
        } catch {
            // Ignore parse errors if artist endpoint returns unexpected HTML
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
