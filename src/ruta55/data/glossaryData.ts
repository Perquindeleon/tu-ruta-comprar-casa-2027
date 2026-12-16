export interface GlossaryTerm {
  term: string;
  explanationEs: string;
  explanationEn: string;
}

export const RUTA55_GLOSSARY: GlossaryTerm[] = [
  {
    term: 'Medicaid',
    explanationEs:
      'Seguro de salud público para personas y familias con ingresos limitados o ciertas condiciones médicas. En Puerto Rico se conoce como Plan Vital.',
    explanationEn:
      'Public health coverage for individuals and families with limited income or qualifying medical needs.',
  },
  {
    term: 'Medicare',
    explanationEs:
      'Seguro de salud federal para personas de 65 años o más, o menores de 65 con ciertas discapacidades.',
    explanationEn:
      'Federal health insurance for people age 65 or older, or under 65 with certain disabilities.',
  },
  {
    term: 'FPL',
    explanationEs:
      'Nivel Federal de Pobreza (Federal Poverty Level). Es una tabla oficial de ingresos que usan muchos programas para definir quién califica.',
    explanationEn:
      'Federal Poverty Level: an official income benchmark used by many assistance programs to determine eligibility.',
  },
  {
    term: 'SSI',
    explanationEs:
      'Seguridad de Ingreso Suplementario. Pago mensual federal para adultos mayores de 65 años o personas con discapacidad con ingresos y recursos muy limitados.',
    explanationEn:
      'Supplemental Security Income: monthly federal payments for adults 65+ or people with disabilities who have limited income and resources.',
  },
  {
    term: 'SSDI',
    explanationEs:
      'Seguro por Incapacidad del Seguro Social. Beneficio mensual para personas que trabajaron y pagaron impuestos al Seguro Social antes de quedar incapacitadas.',
    explanationEn:
      'Social Security Disability Insurance: monthly benefits for people who worked and paid Social Security taxes before becoming disabled.',
  },
  {
    term: 'SNAP',
    explanationEs:
      'Programa de Asistencia Nutricional Suplementaria (cupones o tarjeta EBT para alimentos en EE. UU.).',
    explanationEn:
      'Supplemental Nutrition Assistance Program: monthly food benefits loaded onto an EBT card.',
  },
  {
    term: 'PAN',
    explanationEs:
      'Programa de Asistencia Nutricional en Puerto Rico. Brinda ayuda mensual para compra de alimentos en la isla.',
    explanationEn:
      'Nutrition Assistance Program in Puerto Rico, providing monthly food purchasing support on the island.',
  },
  {
    term: 'AMI',
    explanationEs:
      'Ingreso Medio del Área (Area Median Income). Referencia local de ingresos usada en programas de vivienda.',
    explanationEn:
      'Area Median Income: a local income benchmark commonly used by housing assistance programs.',
  },
  {
    term: 'LIHEAP',
    explanationEs:
      'Programa federal que ayuda a pagar recibos de electricidad, gas o calefacción del hogar.',
    explanationEn:
      'Low Income Home Energy Assistance Program, helping households pay electricity, gas, or heating bills.',
  },
];
