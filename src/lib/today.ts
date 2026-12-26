/** De klok van de server beslist welke dag het is (TZ in de Dockerfile). */
export const today = () => new Date().toLocaleDateString('sv')
