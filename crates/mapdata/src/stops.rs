//! The names of the places passenger jobs stop at. A save names them by token (`bus_stop.city.marseille`,
//! `bus_stop.viewpoints.chzurichw`); the game's language (`/locale/<language>/local`) has them as `marseille`
//! and `ch_cut_zurichw`: a viewpoint is `<country>_cut_<place>`, its token `<country><place>`.

use std::collections::HashMap;

use crate::files::{FileError, GameFiles};
use crate::locale::Strings;

#[derive(Clone, Debug, Default, PartialEq)]
pub struct StopNames {
    /// A save's token (`chzurichw`) or a city's id (`marseille`) -> the name shown (`苏黎世西区`).
    names: HashMap<String, String>,
}

impl StopNames {
    /// The names `language` (`zh_cn`…) has; the game's own definitions first (`files` in mount order).
    pub fn load(files: &GameFiles, language: &str) -> Result<Self, FileError> {
        let strings = Strings::load(files, language)?;
        let mut names = HashMap::new();
        for (key, value) in strings.entries() {
            // A viewpoint's description isn't its name.
            if value.is_empty() || key.ends_with("_desc") {
                continue;
            }
            names.entry(key.to_owned()).or_insert_with(|| value.to_owned());
            // A viewpoint the game shows as `<country>_cut_<place>`: the save has `<country><place>`.
            let bytes = key.as_bytes();
            if bytes.len() > 7 && bytes[2] == b'_' && key[3..].starts_with("cut_") {
                names.entry(format!("{}{}", &key[..2], &key[7..])).or_insert_with(|| value.to_owned());
            }
        }
        Ok(Self { names })
    }

    pub fn len(&self) -> usize {
        self.names.len()
    }

    pub fn is_empty(&self) -> bool {
        self.names.is_empty()
    }

    /// The name of a stop the save writes as `bus_stop.city.marseille` or `bus_stop.viewpoints.chzurichw`;
    /// `None` if the language hasn't got it.
    pub fn stop(&self, attribute: &str) -> Option<&str> {
        let token = attribute.rsplit('.').next()?;
        self.names.get(token).map(String::as_str)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::files::Mount;
    use crate::test_dir::TempDir;

    #[test]
    fn finds_the_name_of_a_city_and_of_a_viewpoint() {
        let dir = TempDir::new();
        let locale = dir.path.join("locale/zh_cn");
        std::fs::create_dir_all(&locale).unwrap();
        std::fs::write(
            locale.join("local.sii"),
            "\u{feff}SiiNunit\n{\nlocalization_db : .localization\n{\n@include \"localization.sui\"\n}\n}\n",
        )
        .unwrap();
        std::fs::write(
            locale.join("localization.sui"),
            "\tkey[]: \"marseille\"\n\tval[]: \"马赛\"\n\tkey[]: \"ch_cut_zurichw\"\n\tval[]: \"苏黎世西区\"\n\tkey[]: \"ch_cut_zurichw_desc\"\n\tval[]: \"一个工业区\"\n",
        )
        .unwrap();
        let files = GameFiles::new(vec![Mount::Folder(dir.path.clone())]);

        let names = StopNames::load(&files, "zh_cn").unwrap();
        assert_eq!(names.stop("bus_stop.city.marseille"), Some("马赛"));
        assert_eq!(names.stop("bus_stop.viewpoints.chzurichw"), Some("苏黎世西区"));
        assert_eq!(names.stop("bus_stop.city.chzurichw_desc"), None);
        assert_eq!(names.stop("bus_stop.city.nowhere"), None);
    }
}
