import {
    BadgeColor,
    Chapter,
    ChapterDetails,
    ChapterProviding,
    ContentRating,
    HomePageSectionsProviding,
    HomeSection,
    HomeSectionType,
    MangaProviding,
    PagedResults,
    Request,
    Response,
    SearchField,
    SearchRequest,
    SearchResultsProviding,
    SourceInfo,
    SourceIntents,
    SourceManga,
    TagSection
} from '@paperback/types'

import {
    parseChapterDetails,
    parseChapters,
    parseHomePageSectionMangas,
    parseMangaDetails,
    parseSearchFields,
    parseSearchResults,
    parseSearchTags,
    parseViewMoreItems
} from './Hentai2ReadParser'
import { buildSearchUrl } from './Hentai2ReadHelper'
import { populateTags } from './Hentai2ReadTags'

export const DOMAIN = 'https://hentai2read.com'

export const Hentai2ReadInfo: SourceInfo = {
    version: '2.0.0',
    name: 'Hentai2Read',
    icon: 'icon.png',
    author: 'EmZedH',
    authorWebsite: 'https://github.com/EmZedH',
    description: 'Extension that pulls manga from hentai2read.com',
    contentRating: ContentRating.ADULT,
    websiteBaseURL: DOMAIN,
    intents: SourceIntents.MANGA_CHAPTERS | SourceIntents.HOMEPAGE_SECTIONS,
    sourceTags: [
        {
            text: '18+',
            type: BadgeColor.YELLOW
        }
    ]
}

export class Hentai2Read implements SearchResultsProviding, MangaProviding, ChapterProviding, HomePageSectionsProviding {

    constructor(private cheerio: CheerioAPI) { }

    requestManager = App.createRequestManager({
        requestsPerSecond: 4,
        requestTimeout: 15000,
        interceptor: {
            interceptRequest: async (request: Request): Promise<Request> => {
                request.headers = {
                    ...(request.headers ?? {}),
                    ...{
                        'referer': `${DOMAIN}/`
                    }
                }

                return request
            },
            interceptResponse: async (response: Response): Promise<Response> => {
                return response
            }
        }
    })

    getMangaShareUrl(mangaId: string): string { return `${DOMAIN}/${mangaId}` }

    async getMangaDetails(mangaId: string): Promise<SourceManga> {
        const request = App.createRequest({
            url: `${DOMAIN}/${mangaId}`,
            method: 'GET'
        })

        const response = await this.requestManager.schedule(request, 1)
        const $ = this.cheerio.load(response.data as string)

        return parseMangaDetails($, mangaId)
    }

    async getChapters(mangaId: string): Promise<Chapter[]> {
        const request = App.createRequest({
            url: `${DOMAIN}/${mangaId}`,
            method: 'GET'
        })

        const response = await this.requestManager.schedule(request, 1)
        const $ = this.cheerio.load(response.data as string)

        return parseChapters($, mangaId)
    }

    async getChapterDetails(mangaId: string, chapterId: string): Promise<ChapterDetails> {
        const request = App.createRequest({
            url: `${DOMAIN}/${chapterId}`,
            method: 'GET'
        })

        const response = await this.requestManager.schedule(request, 1)
        const $ = this.cheerio.load(response.data as string)

        return parseChapterDetails($, mangaId, chapterId)
    }

    async getHomePageSections(sectionCallback: (section: HomeSection) => void): Promise<void> {
        const sections: HomeSection[] = [
            App.createHomeSection({
                id: 'staff-picks',
                title: 'Staff Pick',
                containsMoreItems: true,
                type: HomeSectionType.featured
            }),
            App.createHomeSection({
                id: 'most-viewed',
                title: 'Most Popular',
                containsMoreItems: true,
                type: HomeSectionType.singleRowNormal
            }),
            App.createHomeSection({
                id: 'trending',
                title: 'Trending',
                containsMoreItems: true,
                type: HomeSectionType.singleRowNormal
            }),
            App.createHomeSection({
                id: 'newest',
                title: 'Newest',
                containsMoreItems: true,
                type: HomeSectionType.singleRowNormal
            }),
            App.createHomeSection({
                id: 'top-rated',
                title: 'Top Rating',
                containsMoreItems: true,
                type: HomeSectionType.singleRowNormal
            })
        ]

        await this.populateTags()

        for (const section of sections) {
            const url = `${DOMAIN}/browse/${section.id}/page-1`
            const request = App.createRequest({
                url: url,
                method: 'GET'
            })

            const response = await this.requestManager.schedule(request, 1)
            const $ = this.cheerio.load(response.data as string)

            section.items = parseHomePageSectionMangas($)
            sectionCallback(section)
        }
    }

    async getViewMoreItems(homepageSectionId: string, metadata: any): Promise<PagedResults> {
        const page: number = metadata?.page ?? 1
        const validSections = ['staff-picks', 'most-viewed', 'trending', 'newest', 'top-rated']

        if (!validSections.includes(homepageSectionId)) {
            throw new Error(`Requested to getViewMoreItems for a section ID which doesn't exist: ${homepageSectionId}`)
        }

        const request = App.createRequest({
            url: `${DOMAIN}/browse/${homepageSectionId}/page-${page}`,
            method: 'GET'
        })

        const response = await this.requestManager.schedule(request, 1)
        const $ = this.cheerio.load(response.data as string)

        return parseViewMoreItems($, metadata)
    }

    async getSearchResults(query: SearchRequest, metadata: any): Promise<PagedResults> {
        try {
            const page: number = metadata?.page ?? 1
            const searchUrl = await buildSearchUrl(this.requestManager, query, page)

            const request = App.createRequest({
                url: searchUrl,
                method: 'GET'
            })

            const response = await this.requestManager.schedule(request, 1)
            const $ = this.cheerio.load((response.data as string) ?? '')

            return parseSearchResults($, metadata)
        } catch {
            return App.createPagedResults({
                results: [],
                metadata: undefined
            })
        }
    }

    async getSearchFields(): Promise<SearchField[]> {
        return parseSearchFields()
    }

    async getSearchTags(): Promise<TagSection[]> {
        await this.populateTags()
        return parseSearchTags()
    }

    async supportsTagExclusion(): Promise<boolean> {
        return true
    }

    private async populateTags() {
        try {
            const catRequest = App.createRequest({
                url: `${DOMAIN}/tags/category?page=1`,
                method: 'GET'
            })
            const catResponse = await this.requestManager.schedule(catRequest, 1)
            const $cat = this.cheerio.load((catResponse.data as string) ?? '')

            await populateTags($cat)
        } catch {
            await populateTags(null)
        }
    }
}
