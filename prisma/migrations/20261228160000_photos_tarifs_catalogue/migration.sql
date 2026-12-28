-- Affecter les photos locales aux seules fiches connues. Les tarifs définitifs
-- sont appliqués par les deux grilles, sans afficher de prix intermédiaire.
BEGIN;
SET LOCAL lock_timeout = '4s';

WITH catalogue(nom, unite, photo, fichier) AS (
    VALUES
    ('Aile de poulet', 'kg', 'aile-poulet', 'v1769597439/wcjy7srhn0eafqmnk4q2.png'),
    ('Ail en poudre', '100g', 'ail-poudre', 'v1769536673/wyar2qkne3i3nehckr8o.jpg'),
    ('Ail semoule', '100g', 'ail-semoule', 'v1769536802/l9rfypsttndem9q3puhn.jpg'),
    ('Assaisonnement kefta', '100g', 'kefta', 'v1769537003/efaupzalgi3atelvmcox.png'),
    ('Bœuf pour bourguignon', 'kg', 'bourguignon', 'no-img.png'),
    ('Cannelle moulue 100 g', '100g', 'cannelle', 'v1769536550/zj6dfxdxpxxupb8dl0ev.png'),
    ('Collier d''agneau', 'kg', 'collier-agneau', 'v1769537694/xjnbhsw6egncduqynlcf.webp'),
    ('Côte de bœuf avec os', 'kg', 'cote-boeuf', 'no-img.png'),
    ('Côte de veau', 'kg', 'cote-veau', 'v1769461010/hkl8otrl3ol4ydv4rtvp.png'),
    ('Côtelettes d''agneau', 'kg', 'cotelettes-agneau', 'v1769460797/vdphaagseovlvncwdfsc.png'),
    ('Côtes filet d’agneau', 'kg', 'cotes-filet', 'no-img.png'),
    ('Cuisse de poulet', 'kg', 'cuisse-poulet', 'no-img.png'),
    ('Cumin moulu', '100g', 'cumin', 'v1769460616/ictmeodequq6qpjc0kt5.jpg'),
    ('Entrecôte de bœuf', 'kg', 'entrecote', 'v1769598819/otskyjaal8hajm43hj23.png'),
    ('Épaule d’agneau', 'kg', 'epaule-agneau', 'no-img.png'),
    ('Épaule de veau', 'kg', 'epaule-veau', 'no-img.png'),
    ('Épices pour poulet', '100g', 'epices-poulet', 'v1769537335/jqikxpzdqapisw8csepg.jpg'),
    ('Épices tex-mex', '100g', 'tex-mex', 'v1769537139/w9phoyccmg3uamzfefsv.jpg'),
    ('Escalope de dinde', 'kg', 'escalope-dinde', 'no-img.png'),
    ('Escalope de veau', 'kg', 'escalope-veau', 'no-img.png'),
    ('Escalopes de poulet', 'kg', 'escalopes-poulet', 'v1769460633/uineae4zeu9swsf1dewq.png'),
    ('Faux-filet de bœuf', 'kg', 'faux-filet', 'no-img.png'),
    ('Filet de bœuf', 'kg', 'filet-boeuf', 'no-img.png'),
    ('Filet de poulet', 'kg', 'filet-poulet', 'no-img.png'),
    ('Foie de bœuf', 'kg', 'foie-boeuf', 'v1769598372/uq2jtstcp2iddqurq9hp.png'),
    ('Gigot d''agneau', 'kg', 'gigot-agneau', 'v1769460815/cvwt74trucbtpxalh8mj.png'),
    ('Jarret de bœuf', 'kg', 'jarret-boeuf', 'no-img.png'),
    ('Jarret de veau', 'kg', 'jarret-veau', 'no-img.png'),
    ('Macreuse', 'kg', 'macreuse', 'v1769598395/d4lqcdpaasgp48hilr6b.png'),
    ('Mélange Ras el hanout', '100g', 'ras-el-hanout', 'v1769460580/z99eb77venvtoh4u0eft.jpg'),
    ('Paleron de bœuf', 'kg', 'paleron', 'no-img.png'),
    ('Pilon de poulet', 'kg', 'pilon-poulet', 'v1769597490/cldc40vo2fzsc5sq2z6t.png'),
    ('Piment doux', '100g', 'piment-doux', 'v1769537222/bgkdxbn6jwfux14loptz.png'),
    ('Poulet entier', 'pièce', 'poulet-entier', 'v1769460650/tvre1ygenqs9qkejzatb.png'),
    ('Rôti de veau', 'kg', 'roti-veau', 'no-img.png'),
    ('Rumsteck de bœuf', 'kg', 'rumsteck', 'no-img.png'),
    ('Semoule fine', 'kg', 'semoule', 'v1769460538/dvatdtptzoygvvgth4wb.webp'),
    ('Souris d’agneau', 'kg', 'souris-agneau', 'no-img.png'),
    ('Steak haché', 'kg', 'steak-hache', 'v1769460366/vawbfxajukdps488g86h.png'),
    ('Veau pour blanquette', 'kg', 'blanquette', 'no-img.png'),
    ('Merguez', 'kg', 'merguez', 'no-img.png'),
    ('Huile d''olive', 'litre', 'huile-olive', 'no-img.png'),
    ('Boeuf à bourguignon', 'kg', 'bourguignon', 'no-img.png'),
    ('Épaule d''agneau', 'kg', 'epaule-agneau', 'no-img.png'),
    ('Entrecôte de boeuf', 'kg', 'entrecote', 'no-img.png')
)
UPDATE "Article" AS a
SET image = '/images/' || c.photo || '.webp',
    "updatedAt" = CURRENT_TIMESTAMP
FROM catalogue AS c
WHERE a.name = c.nom AND a.unit = c.unite
  AND (a.image = '/images/no-img.png'
       OR a.image = 'https://res.cloudinary.com/ddqrywesr/image/upload/' || c.fichier);

COMMIT;
