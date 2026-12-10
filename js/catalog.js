export const modules = [
 {id:'mail',icon:'mail',title:'Фишинговые письма',desc:'Исследуйте входящие письма и распознавайте уловки отправителей.',count:13,unit:'заданий',color:'violet'},
 {id:'password',icon:'lock',title:'Безопасность паролей',desc:'Проверьте стойкость паролей и научитесь защищать свои аккаунты.',count:8,unit:'заданий',color:'mint'},
 {id:'links',icon:'link',title:'Подозрительные ссылки',desc:'Разбирайте адреса сайтов и находите поддельные домены.',count:13,unit:'заданий',color:'blue'},
 {id:'scam',icon:'chat',title:'Интернет-мошенничество',desc:'Выбирайте безопасные действия в переписке с незнакомцами.',count:13,unit:'заданий',color:'orange'},
 {id:'caesar',icon:'cipher',title:'Шифр Цезаря',desc:'Зашифруйте записку, расшифруйте ответ и определите ключ по буквам.',count:8,unit:'заданий',color:'blue'},
 {id:'terminal',icon:'terminal',title:'Терминал и файлы',desc:'Расследуйте инциденты в виртуальной файловой системе.',count:6,unit:'миссий',color:'teal'},
 {id:'final',icon:'final',title:'Итоговый тест',desc:'Проверьте знания по всем темам в одном испытании.',count:24,unit:'вопроса',color:'pink'}
];
export const moduleUrl = id => id === 'terminal' ? 'terminal.html' : 'quiz.html?module='+id;
