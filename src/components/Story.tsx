import { useEffect } from 'react';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { BrandHeader, BrandFooter } from './Brand';

type Chapter = { title: string; body: string };

const photos = {
  childhood: {
    file: 'casa-de-madera.webp', width: 864, height: 1536,
    es: ['Casa de madera con ventanas amarillas y techo de zinc bajo un árbol.', 'La casa donde crecí en Monte Plata, República Dominicana.'],
    en: ['Wooden house with yellow window frames and a corrugated metal roof beneath a tree.', 'The house where I grew up in Monte Plata, Dominican Republic.'],
  },
  family: {
    file: 'familia.webp', width: 1536, height: 884,
    es: ['Siete miembros de mi familia, juntos frente a la puerta de la casa de madera.', 'Mi familia en la casa de Monte Plata.'],
    en: ['Seven members of my family standing together at the door of the wooden house.', 'My family at our home in Monte Plata.'],
  },
  newHome: {
    file: 'casa-nueva.webp', width: 1536, height: 1151,
    es: ['Casa de una planta con un amplio jardín y palmeras a la izquierda de la entrada.', 'La casa nueva de la familia.'],
    en: ['Single-story house with a wide lawn and palm trees to the left of the entrance.', 'Our family’s new home.'],
  },
};

function StoryPhoto({ name, eager = false, paired = false }: {
  name: keyof typeof photos;
  eager?: boolean;
  paired?: boolean;
}) {
  const { lang } = useLanguage();
  const photo = photos[name];
  const [alt, caption] = photo[lang];
  const image = <img src={'/images/mi-historia/' + photo.file} width={photo.width} height={photo.height}
      alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" />;
  if (paired) return image;
  return <figure className="story-photo">
    {image}
    <figcaption>{caption}</figcaption>
  </figure>;
}

function chapters(en: boolean): Chapter[] {
  return en ? [
    { title: 'My first job in Puerto Rico', body: 'On February 11, 1996, I arrived in Puerto Rico. I was 20. My first job was in construction, earning $3.75 an hour.' },
    { title: 'Learning and teaching', body: 'I went to college while working. In 2000, I graduated in Information Systems from the Ana G. Méndez University System. I also taught programming and worked in retail and management.' },
    { title: 'My first home', body: 'I bought my first home at 25. Over time, I bought four properties in Puerto Rico. Today I want to help you answer two questions about your own home purchase. How much can you afford each month? How much will you need at closing?' },
    { title: 'What I learned from losing money', body: 'I lost money day trading and using leverage. That experience taught me to ask what I could lose as well as what I might gain. I want to talk about those mistakes as openly as I talk about building wealth.' },
    { title: 'Why I share what I’ve learned', body: 'Through financial education, I get to teach and help people make informed decisions. I share these tools for free in English and Spanish so you can explore your own questions at your own pace.' },
  ] : [
    { title: 'Mi primer trabajo en Puerto Rico', body: 'El 11 de febrero de 1996 llegué a Puerto Rico. Tenía 20 años. Mi primer trabajo fue en la construcción, donde ganaba $3.75 la hora.' },
    { title: 'Estudiar y enseñar', body: 'Mientras trabajaba, estudié en la universidad. En el año 2000 me gradué en Sistemas de Información en el Sistema Universitario Ana G. Méndez. También fui profesor de programación y trabajé en el comercio minorista y la administración.' },
    { title: 'Mi primera vivienda', body: 'A los 25 años compré mi primera vivienda. Con el tiempo adquirí cuatro propiedades en Puerto Rico. Hoy quiero ayudarte a responder dos preguntas sobre tu propia compra. ¿Cuánto puedes pagar cada mes? ¿Cuánto dinero necesitarás para el cierre?' },
    { title: 'Lo que aprendí al perder dinero', body: 'Perdí dinero haciendo day trading y utilizando apalancamiento. Esa experiencia me enseñó a preguntarme cuánto podía perder además de cuánto podía ganar. Quiero hablarte de esos errores con la misma franqueza con la que te hablo de construir patrimonio.' },
    { title: 'Por qué comparto lo que aprendí', body: 'La educación financiera me permite enseñar y ayudar a otras personas a tomar decisiones informadas. Por eso comparto estas herramientas gratuitas en español e inglés, para que puedas explorar tus propias preguntas a tu ritmo.' },
  ];
}

function StoryHeading({ full = false }) {
  const en = useLanguage().lang === 'en';
  const Heading = full ? 'h1' : 'h2';
  return <div><span className="kicker">{en ? 'My story' : 'Mi historia'}</span>
    <Heading>{en ? 'From Monte Plata to here.' : 'De Monte Plata hasta aquí.'}</Heading></div>;
}

export function StoryIntro() {
  const en = useLanguage().lang === 'en';
  return <section className="story-intro">
    <div className="wrap">
      <StoryPhoto name="childhood"/>
      <div className="intro-copy">
        <StoryHeading/>
        <p>{en ? 'I grew up in a small wooden house in Monte Plata, in the Dominican Republic. At 20, I arrived in Puerto Rico and started working in construction for $3.75 an hour.' : 'Crecí en una pequeña casa de madera en Monte Plata, República Dominicana. A los 20 años llegué a Puerto Rico y comencé trabajando en la construcción por $3.75 la hora.'}</p>
        <p>{en ? 'Over time, I went to college, bought properties, made mistakes and learned financial lessons I want to share with you today.' : 'Con el tiempo estudié, compré propiedades, cometí errores y aprendí lecciones financieras que hoy quiero compartir contigo.'}</p>
        <a className="primary" href="/mi-historia">{en ? 'Get to know my story' : 'Conoce mi historia'} <ArrowRight size={18}/></a>
      </div>
    </div>
  </section>;
}

function Childhood() {
  const en = useLanguage().lang === 'en';
  return <section className="childhood wrap">
    <StoryPhoto name="childhood" eager/>
    <div>
      <h2>{en ? 'Where it all began.' : 'Donde todo comenzó.'}</h2>
      <p>{en
        ? 'I grew up in this small wooden house in Monte Plata, in the Dominican Republic. That doorway reminds me of my family and the opportunities my parents worked so hard to give us.'
        : 'Crecí en esta pequeña casa de madera en Monte Plata, República Dominicana. Esa puerta me recuerda a mi familia y las oportunidades que mis padres se esforzaron tanto por darnos.'}</p>
      <p>{en
        ? 'Long before I bought my first home, I learned here what it means to build a future for your children.'
        : 'Mucho antes de comprar mi primera vivienda, aquí aprendí lo que significa construir un futuro para los hijos.'}</p>
    </div>
  </section>;
}

function ParentsTribute() {
  const en = useLanguage().lang === 'en';
  return <section className="parents">
    <div className="wrap">
      <h2>{en ? 'My first lessons in life.' : 'Mis primeras lecciones de vida.'}</h2>
      <StoryPhoto name="family"/>
      <div className="tribute-copy">
        <div>
          <p>{en
            ? 'My parents never finished high school, but they did everything they could to give us the chance to get an education.'
            : 'Mis padres nunca terminaron la escuela secundaria, pero hicieron todo lo que estuvo a su alcance para que nosotros pudiéramos estudiar.'}</p>
          <p>{en
            ? 'My mother, Susana Aquino, is a fighter who crossed borders in search of better opportunities for her children. She is still with me and continues to be an example of strength, perseverance and love. My father, David De León, was always there for us, supporting us and teaching us by example.'
            : 'Mi madre, Susana Aquino, es una mujer luchadora que cruzó fronteras buscando mejores oportunidades para sus hijos. Sigue conmigo y continúa siendo un ejemplo de fortaleza, perseverancia y amor. Mi padre, David De León, siempre estuvo presente, apoyándonos y enseñándonos con su ejemplo.'}</p>
          <p>{en
            ? 'They taught me the value of hard work, honesty and education, and how important it is to keep moving forward.'
            : "De ellos aprendí el valor del trabajo, la honestidad, la educación y la importancia de echar siempre pa'lante."}</p>
        </div>
        <p className="inheritance">{en
          ? 'My first great inheritance was the values my parents passed on to me.'
          : 'Mi primera gran herencia fueron los valores que recibí de mis padres.'}</p>
      </div>
    </div>
  </section>;
}

function FamilyHomes() {
  const en = useLanguage().lang === 'en';
  return <section className="homes wrap">
    <h2>{en ? 'What we built together.' : 'Lo que construimos juntos.'}</h2>
    <figure className="story-photo">
      <div className="house-pair">
        <StoryPhoto name="childhood" paired/>
        <StoryPhoto name="newHome" paired/>
      </div>
      <figcaption>{en ? 'The wooden house where I grew up and our family’s new home.' : 'La casa de madera donde crecí y la casa nueva de la familia.'}</figcaption>
    </figure>
    <p>{en
      ? 'When I see these two houses side by side, I think about my parents’ years of hard work and the chance they gave us to study. To me, that’s what progress looks like in a family. What one generation works for gives the next one more choices.'
      : 'Al ver estas dos casas juntas, pienso en los años de trabajo de mis padres y en la oportunidad que nos dieron de estudiar. Para mí, así se ve el progreso en una familia. El esfuerzo de una generación le abre más caminos a la siguiente.'}</p>
  </section>;
}

export default function Story() {
  const en = useLanguage().lang === 'en';
  const timeline = chapters(en);
  const closing = timeline[timeline.length - 1];
  useEffect(() => { document.title = (en ? 'My story' : 'Mi historia') + ' | Perquin de León'; }, [en]);
  return <div className="brand-page">
    <BrandHeader/>
    <main id="inicio">
      <div className="story-cover"><div className="wrap">
        <StoryHeading full/>
        <img src="/perquin-portrait.webp" alt="Perquin de León"/>
      </div></div>
      <article className="biography">
        <Childhood/>
        <ParentsTribute/>
        <div className="chapters wrap">
          {timeline.slice(0, -1).map(({ title, body }) => <section key={title}>
            <h2>{title}</h2>
            <p>{body}</p>
          </section>)}
        </div>
        <FamilyHomes/>
        <div className="chapters wrap">
          <section>
            <h2>{closing.title}</h2>
            <div>
              <p>{closing.body}</p>
              <a href="/#herramientas-perquin" className="primary">{en ? 'Explore my tools' : 'Explora mis herramientas'} <ArrowRight size={18}/></a>
            </div>
          </section>
        </div>
      </article>
    </main>
    <BrandFooter/>
  </div>;
}
