// Independent synthetic teaching curriculum; no test-fixture imports.
// Runtime verifies every identity key, move and explanation predicate.
export const lessonJSON = `{
  "version": 1,
  "provenance": "U3-01B-4H2 independently authored synthetic-position curriculum; not imported from test fixtures; no move ranking",
  "entries": [
    {
      "id": "A-0",
      "sourceId": "fixture-A",
      "curriculumSourceKey": "a3716ede6088236618d0d891db3056e3ee76e919ff6f1fc14924cc0e555d9db1",
      "curriculumHistoryRouteKey": "05cc1f282a1819471c0d6cacfc5a6631b56a6b8a39ccbcc996db39dc641c4a19",
      "curriculumBoardSideKey": "857cfb5422a95894d635bfcd2f122f3de71cf8b7c112c0a25d4a308036c12524",
      "side": "red",
      "ply": 0,
      "route": [],
      "move": {
        "from": {
          "r": 7,
          "c": 0
        },
        "to": {
          "r": 7,
          "c": 4
        }
      },
      "lesson": "CHECK"
    },
    {
      "id": "B-0",
      "sourceId": "fixture-B",
      "curriculumSourceKey": "8fb826056d206c045bb409dcc6f21744501b4c4083187aebfae2e7f4d8a529fb",
      "curriculumHistoryRouteKey": "05cc1f282a1819471c0d6cacfc5a6631b56a6b8a39ccbcc996db39dc641c4a19",
      "curriculumBoardSideKey": "38d6aad8825f45ee2f03ba3377661970c7862635df7178e6aff3328fa5bfcd0c",
      "side": "red",
      "ply": 0,
      "route": [],
      "move": {
        "from": {
          "r": 4,
          "c": 0
        },
        "to": {
          "r": 6,
          "c": 0
        }
      },
      "lesson": "CAPTURE_RECAPTURE"
    },
    {
      "id": "C-0",
      "sourceId": "fixture-C",
      "curriculumSourceKey": "2a6beb2a27d6b05e4047d39cab98b209c432e2fc72babf2e1fa38f044627b54e",
      "curriculumHistoryRouteKey": "05cc1f282a1819471c0d6cacfc5a6631b56a6b8a39ccbcc996db39dc641c4a19",
      "curriculumBoardSideKey": "8b13140ec167541e5d0a7794affdfc680332daa9f8980aecfad2df5687e6d087",
      "side": "red",
      "ply": 0,
      "route": [],
      "move": {
        "from": {
          "r": 2,
          "c": 0
        },
        "to": {
          "r": 2,
          "c": 4
        }
      },
      "lesson": "LEGAL_ROOK"
    },
    {
      "id": "D-0",
      "sourceId": "fixture-D",
      "curriculumSourceKey": "cd3752f2099f53016d4e349b2b3b224c82c4b17fc10f918bcc5509eba7d98da9",
      "curriculumHistoryRouteKey": "05cc1f282a1819471c0d6cacfc5a6631b56a6b8a39ccbcc996db39dc641c4a19",
      "curriculumBoardSideKey": "d92f26dd8268b5f24407b919809e1df2081fe7e5a631473f93b653ddd344a32f",
      "side": "red",
      "ply": 0,
      "route": [],
      "move": {
        "from": {
          "r": 8,
          "c": 0
        },
        "to": {
          "r": 8,
          "c": 4
        }
      },
      "lesson": "CHECK"
    },
    {
      "id": "A-1",
      "sourceId": "fixture-A",
      "curriculumSourceKey": "a3716ede6088236618d0d891db3056e3ee76e919ff6f1fc14924cc0e555d9db1",
      "curriculumHistoryRouteKey": "63532e84d4f25eed27fb168322eae994772e74cc5f604294dcfa985040b6e1ac",
      "curriculumBoardSideKey": "a7ffc49b94c6c9483660711bcc4a67fb5353b72c23125b17c2c6291b0656a376",
      "side": "black",
      "ply": 1,
      "route": [
        {
          "from": {
            "r": 7,
            "c": 0
          },
          "to": {
            "r": 7,
            "c": 4
          }
        }
      ],
      "move": {
        "from": {
          "r": 8,
          "c": 0
        },
        "to": {
          "r": 8,
          "c": 4
        }
      },
      "lesson": "ANSWER_CHECK"
    },
    {
      "id": "B-1",
      "sourceId": "fixture-B",
      "curriculumSourceKey": "8fb826056d206c045bb409dcc6f21744501b4c4083187aebfae2e7f4d8a529fb",
      "curriculumHistoryRouteKey": "96a55f7507d53fecae86651a1b5662379595588a85eb316518d2fbc2ed7a0555",
      "curriculumBoardSideKey": "fdc06e1599735fd08c227adbd888f3827222cb0693461ebce41a2557fd58da49",
      "side": "black",
      "ply": 1,
      "route": [
        {
          "from": {
            "r": 4,
            "c": 0
          },
          "to": {
            "r": 6,
            "c": 0
          }
        }
      ],
      "move": {
        "from": {
          "r": 6,
          "c": 3
        },
        "to": {
          "r": 6,
          "c": 0
        }
      },
      "lesson": "RECAPTURE"
    }
  ]
}`;
