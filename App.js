import { useCallback, useEffect, useRef, useState } from "react";
import { ContributionForm } from "./components/contribution/ContributionForm";
import { DataList } from "./components/data/DataList";
import { ExpenceForm } from "./components/expence/ExpenceForm";
import { NavTabs } from "./components/navigations/NavTabs";
import { LinkButton } from "./components/UIElements/buttons/LinkButton";
import { Loader } from "./components/UIElements/loader/Loader";
import DBMap from "./resource/DBMap.json";
import {
  CONTRIBUTION,
  EXPENSE,
  EXPENSE_CONTRIBUTION,
  REPORT,
  MEMBER_REPORT,
} from "./utils/Constants";
import { FIREBASE_URL as backEndUrl } from "./utils/URL";
import { DBSourceDropDown } from "./components/Settings/DBSourceDropDown";
import { Login } from "./components/authentication/Login";
import { Popup } from "./components/message/Popup";

const getDataSource = () => {
  const dataSource = localStorage.getItem("data_source");
  const preSelectedDb = dataSource;
  if (preSelectedDb) return DBMap.find((db) => db.dbName === preSelectedDb);
  return DBMap[DBMap.length - 1];
};

function App() {
  const [data, setData] = useState([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [currentTab, setCurrentTab] = useState(CONTRIBUTION);
  const [loading, setLoading] = useState(false);
  const [prevTab, setPrevTab] = useState([]);
  const [dbDropDown, setDBDropDown] = useState(false);
  const [dataSource, setDataSource] = useState(getDataSource());
  const [loggedIn, setLoggedIn] = useState(false);
  const [isAdmin, setAdmin] = useState(false);
  const allData = useRef(null);
  const [popupText, setPopupText] = useState("");

  const fetchDataFromDB = useCallback(async () => {
    if (loggedIn && !allData.current)
      return fetch(backEndUrl + dataSource.dbName)
        .then((response) => {
          allData.current = response.json();
          return allData.current;
        })
        .catch((err) => {
          setLoading(false);
          window.alert("Error connecting data source " + dataSource.dbName);
        });
    else return allData.current;
  }, [dataSource, loggedIn]);

  const getAllData = useCallback(() => {
    fetchDataFromDB().then((object) => {
      let dataArray = [];
      let sumTotal = 0;
      for (const key in object) {
        if (Object.hasOwnProperty.call(object, key)) {
          const element = object[key];
          element.key = key;
          if (
            element.type === currentTab ||
            element.type === EXPENSE_CONTRIBUTION
          ) {
            sumTotal += element.ammount;
            dataArray.push(element);
          }
        }
      }
      setData(
        dataArray.sort((a, b) => {
          return a.dateTime < b.dateTime;
        })
      );
      setTotalAmount(sumTotal);
      setLoading(false);
    });
  }, [fetchDataFromDB, currentTab]);

  const postData = useCallback(
    (data) => {
      setLoading(true);
      allData.current = null;
      fetch(backEndUrl + dataSource.dbName, {
        method: "POST",
        body: JSON.stringify(data),
        headers: { "Content-type": "application/json" },
      })
        .then((response) => {
          if (!response.ok) window.alert("Somthing went wrong!!");
          getAllData();
        })
        .catch((err) => {
          console.log(err);
          window.alert("Error saving data in " + dataSource.dbName);
        });
    },
    [getAllData, dataSource]
  );

  const handleDelete = (key) => {
    if (isAdmin)
      fetch(`${backEndUrl}${dataSource.dbNameShort}/${key}.json`, {
        method: "DELETE",
        headers: {
          "Content-type": "application/json",
        },
      }).then((response) => {
        if (response.ok) {
          allData.current = null;
          getAllData();
        }
      });
    else setPopupText("You are not allowed to delete");
  };

  const viewReport = useCallback(() => {
    const memberData = JSON.parse(JSON.stringify(dataSource.membersData));
    fetchDataFromDB().then((allEntries) => {
      let totalExpense = 0;
      for (const key in allEntries) {
        if (Object.hasOwnProperty.call(allEntries, key)) {
          const element = allEntries[key];
          if (
            element.type === CONTRIBUTION ||
            element.type === EXPENSE_CONTRIBUTION
          ) {
            for (const member of memberData) {
              if (element.memberId === member.memberId) {
                member.ammount += element.ammount;
                break;
              }
            }
          }
          if (element.type === EXPENSE || element.type === EXPENSE_CONTRIBUTION)
            totalExpense += element.ammount;
        }
      }
      const perHead = (totalExpense / memberData.length).toFixed(2);
      setTotalAmount(perHead);
      memberData.forEach((e) => {
        if (e.ammount > perHead) e.credit = (e.ammount - perHead).toFixed(2);
        else if (e.ammount < perHead) e.debt = (perHead - e.ammount).toFixed(2);
      });
      setData(memberData);
      setLoading(false);
    });
  }, [fetchDataFromDB, dataSource]);

  const viewMemberData = (memberId) => {
    setPrevTab((prevTab) => [...prevTab, currentTab]);
    setCurrentTab(MEMBER_REPORT);
    fetchDataFromDB().then((allEntries) => {
      let dataArray = [];
      let totalContribution = 0;
      for (const key in allEntries) {
        if (Object.hasOwnProperty.call(allEntries, key)) {
          const element = allEntries[key];
          if (element.memberId === memberId) {
            let label = "";
            if (element.type?.includes("ex")) label = "Spent";
            if (element.type?.includes("cr")) {
              totalContribution += element.ammount;
              if (label.length > 0) label = label + " & ";
              label = label + "Contributed";
            }
            element.label = label;
            dataArray.push(element);
          }
        }
      }
      setTotalAmount(totalContribution);
      setData(
        dataArray.sort((a, b) => {
          return a.dateTime < b.dateTime;
        })
      );
      setLoading(false);
    });
  };

  const handlePopupResponse = useCallback(() => {
    setLoading(true);
    setPopupText("");
    getAllData();
  }, [getAllData]);

  const changeDataSource = useCallback(
    (selectedDB) => {
      if (dataSource !== selectedDB) {
        setLoading(true);
        localStorage.setItem("data_source", selectedDB.dbName);
        allData.current = null;
        setDataSource(selectedDB);
      }
      setDBDropDown(false);
    },
    [dataSource]
  );

  const handleTabChange = useCallback(
    (e) => {
      const nextTab = e.target.id;
      const tabHistory = prevTab;
      if (tabHistory.length > 0) {
        const lastTab = tabHistory[tabHistory.length - 1];
        if (lastTab === nextTab) tabHistory.pop();
      }
      setPrevTab([...tabHistory, currentTab]);
      setCurrentTab(nextTab);
    },
    [currentTab, prevTab]
  );

  const goBack = useCallback(
    (e) => {
      if (prevTab.length > 0) {
        setCurrentTab(prevTab.pop());
        setPrevTab(prevTab);
      }
    },
    [prevTab]
  );

  useEffect(() => {
    setLoading(true);
    if (currentTab === REPORT) viewReport();
    else if (currentTab === MEMBER_REPORT) return;
    else getAllData();
  }, [getAllData, currentTab, viewReport, dataSource]);

  const lbStyle = { width: "40%", padding: "10px" };
  return (
    <div className="App">
      {popupText.length > 0 && (
        <Popup text={popupText} onButtonClick={handlePopupResponse} />
      )}
      {loggedIn ? (
        <>
          {dbDropDown && (
            <DBSourceDropDown items={DBMap} onSelect={changeDataSource} />
          )}
          <header>
            <div className={`row`}>
              <h2 className="heading">Trip Exp</h2>
              <label
                className="data-source-title"
                onClick={() => setDBDropDown(!dbDropDown)}
              >
                {dataSource.title}
              </label>
              {currentTab !== "rp" && currentTab !== "m-rp" ? (
                <LinkButton
                  title={"Report"}
                  handleClick={handleTabChange}
                  id={"rp"}
                  style={lbStyle}
                />
              ) : (
                <LinkButton
                  title={"Back"}
                  handleClick={goBack}
                  style={lbStyle}
                />
              )}
            </div>
            {(currentTab === CONTRIBUTION || currentTab === EXPENSE) && (
              <NavTabs handleClick={handleTabChange} activeTab={currentTab} />
            )}
          </header>
          {currentTab === CONTRIBUTION && dataSource.status === "active" && (
            <ContributionForm submitData={postData} />
          )}
          {currentTab === EXPENSE && dataSource.status === "active" && (
            <ExpenceForm submitData={postData} />
          )}
          {loading ? (
            <Loader />
          ) : (
            <DataList
              handleDelete={handleDelete}
              handleClick={viewMemberData}
              items={data}
              totalAmount={totalAmount}
              tab={currentTab}
            />
          )}
          <div className="col-12">
            <span className="copyright label">&copy; Sunny Kumar</span>
          </div>
        </>
      ) : (
        <Login login={setLoggedIn} isAdmin={setAdmin} />
      )}
    </div>
  );
}

export default App;
