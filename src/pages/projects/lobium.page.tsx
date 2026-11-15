import Main from "@/components/atomic/Main/Main"
import Section from "@/components/atomic/Section/Section"
import Footer from "@/components/organism/Footer/Footer"
import Header from "@/components/organism/Header/Header"
import React from "react"
import Head from "next/head"
import Image from "next/image"
import Link from "next/link"
import LinkBox from "@/components/atomic/LinkBox/LinkBox"
import PlusBand from "@/components/molecular/PlusBand/PlusBand"
import { GetStaticProps, NextPage } from "next"
import { COMMON_TNS, PAGES_TNS } from "@/lib/i18n/consts"
import { DEFAULT_LOCALE, HOST_URL } from "@/lib/utils/consts"
import { serverSideTranslations } from "next-i18next/serverSideTranslations"

const ImageCard: React.FC<{ src: string }> = (props) => {
   const { src } = props

   return (
      <div>
         <Link href={src} passHref className="image-wrapper card" target="_blank">
            <Image
               alt="Lobium Project Image"
               height={280}
               className="object-contain"
               src={src}
               style={{ height: 280, width: 340 }}
               width={340}
            />
         </Link>
      </div>
   )
}

const LobiumPage: NextPage = () => (
   <div>
      <Head>
         <title>Lobium | Berke Karagöz</title>
         <meta
            content="Lobium provides tournaments across competitive games while improving tournament organization technologies."
            name="description"
         />
         <meta content={`${HOST_URL}/projects/lobium`} property="og:url" />
         <meta content="website" property="og:type" />
         <meta content="Lobium | Berke Karagöz" property="og:title" />
         <meta
            content="Lobium provides tournaments across competitive games while improving tournament organization technologies."
            property="og:description"
         />
         <meta content={`${HOST_URL}/og/lobium.png`} property="og:image" />
         <meta content="1200" property="og:image:width" />
         <meta content="630" property="og:image:height" />
         <meta
            content="Lobium tournament stage creator: a team list beside a single-elimination bracket in three rounds."
            property="og:image:alt"
         />
         <meta content="summary_large_image" name="twitter:card" />
         <link href="/favicon.ico" rel="icon" />
      </Head>
      <Header />
      <Main>
         <PlusBand className="h-24" />
         <Section className="flex-col py-8">
            <h1 className="text-5xl font-semibold text-center text-caption-color lg:text-left">
               Lobium
            </h1>
            <hr className="mt-4 mb-8 divider" />
            <div className="flex flex-col items-center justify-around gap-8 p-2 lg:flex-row card-backdrop">
               <article className="p-3 mb-4 card max-w-prose">
                  <h2 className="font-semibold text-caption-color">Description</h2>
                  <p className="mt-2 indent-sm">
                     Lobium (Latin for {"'lobby'"}) provides tournaments across
                     competitive games while improving tournament organization
                     technologies. It provides a set of tools for communication,
                     tournament components generation, broadcasting, data collection,
                     and aiding tools for organizers and/or users. These sets of
                     tools will determine a standard for a better user experience to
                     get rid of inconveniences caused by inefficient and unpleasant
                     end-user technologies.
                  </p>

                  <p className="mt-2 indent-sm">
                     Organizers are able to put the components they want to their own
                     website which increases the customizability and branding value.
                     The tools made for communication allow efficient and effective
                     communication between the tournament organizers and competitors
                     by presenting technologies that manage communication platforms
                     that utilize protocols such as instant messaging and VoIP. This
                     way communication is instant and the competition experience is
                     enhanced. Lobium also provides a virtual remote production
                     studio that will reduce the entry-level and the costs of
                     broadcasting.
                  </p>

                  <h2 className="mt-2 font-semibold text-caption-color">
                     Technology
                  </h2>

                  <code className="block indent-sm">
                     React, Redux Toolkit, Material-UI, Reacti18next, Express.js,
                     mongoDB, mongoose, Discord.js, socket.io, Electron, Mocha...
                  </code>

                  <p className="mt-2 text-right text-caption-color">
                     <em>
                        Design documents are more than <strong>400</strong> pages!
                     </em>
                  </p>
               </article>
               <div className="w-full max-w-prose ">
                  <iframe
                     allowFullScreen
                     allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                     className="w-full card"
                     frameBorder="0"
                     height="480"
                     src="https://www.youtube.com/embed/YqEZoW4B0Y8"
                     title="YouTube video player"
                  />
               </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 p-2 mt-8 card-backdrop">
               <div className="flex gap-2">
                  <ImageCard src="/assets/projects/LobiumRedactedPoster.jpg" />
                  <ImageCard src="/assets/projects/Lobium-System-Award.jpg" />
                  <ImageCard src="/assets/projects/Lobium-1.png" />
                  <ImageCard src="/assets/projects/Lobium-2.png" />
               </div>
               <div className="flex gap-2">
                  <ImageCard src="/assets/projects/Lobium-3.png" />
                  <ImageCard src="/assets/projects/Lobium-4.jpg" />
                  <ImageCard src="/assets/projects/Lobium-5.jpg" />
                  <ImageCard src="/assets/projects/Lobium-6.jpg" />
               </div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 px-2 py-4 mt-8 card-backdrop">
               <LinkBox className="p-2 card link" href="https://alpha.lobium.com">
                  alpha.lobium.com
               </LinkBox>
               <div>
                  <span className="text-subtitle-color">Non-Production:</span>
               </div>
               <LinkBox
                  className="p-2 card link"
                  href="https://front.netlify.cloudflare.lobium.com/"
               >
                  front.netlify.cloudflare.lobium.com (Whitelisted registration)
               </LinkBox>
               <LinkBox
                  className="p-2 card link"
                  href="https://lobium-organize-backend.herokuapp.com"
               >
                  lobium-organize-backend.herokuapp.com
               </LinkBox>
            </div>
         </Section>
         <PlusBand className="h-24" />
      </Main>
      <Footer />
   </div>
)

export const getStaticProps: GetStaticProps = async ({
   locale = DEFAULT_LOCALE,
}) => ({
   props: await serverSideTranslations(locale, [PAGES_TNS, COMMON_TNS]),
})

export default LobiumPage
